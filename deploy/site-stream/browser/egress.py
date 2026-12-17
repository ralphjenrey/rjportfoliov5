"""CONNECT relay for configured public HTTPS hosts, reachable on one slot's private bridge."""
import asyncio
import ipaddress
import json
import os
import socket


async def pipe(source, destination):
    while data := await source.read(65536):
        destination.write(data)
        await destination.drain()
    if destination.can_write_eof():
        destination.write_eof()


async def main():
    allowed = set(json.loads(os.environ["STREAM_ALLOWED_HOSTS"]))
    open_connections = asyncio.Semaphore(64)

    async def connect(reader, writer):
        upstream = None
        async with open_connections:
            try:
                async with asyncio.timeout(8):
                    header = await reader.readuntil(b"\r\n\r\n")
                    method, address, version = header.split(b"\r\n", 1)[0].decode("ascii").split()
                    host, _, port = address.partition(":")
                    if method != "CONNECT" or version not in {"HTTP/1.1", "HTTP/1.0"} or port != "443" or host not in allowed:
                        writer.write(b"HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n")
                        await writer.drain()
                        return
                    candidates = await asyncio.get_running_loop().getaddrinfo(
                        host, 443, family=socket.AF_INET, type=socket.SOCK_STREAM,
                    )
                    addresses = {ipaddress.ip_address(item[4][0]) for item in candidates}
                    if not addresses or any(not ip.is_global or ip.is_multicast for ip in addresses):
                        raise ValueError("Non-public address")
                    for ip in addresses:
                        try:
                            incoming, upstream = await asyncio.wait_for(asyncio.open_connection(str(ip), 443), 2)
                            break
                        except (OSError, TimeoutError):
                            continue
                    if upstream is None:
                        raise OSError("Destination unavailable")
                    writer.write(b"HTTP/1.1 200 Connection Established\r\n\r\n")
                    await writer.drain()
                async with asyncio.timeout(300):
                    async with asyncio.TaskGroup() as streams:
                        streams.create_task(pipe(reader, upstream))
                        streams.create_task(pipe(incoming, writer))
            except (OSError, TimeoutError, ValueError, asyncio.IncompleteReadError, asyncio.LimitOverrunError, ExceptionGroup):
                pass
            finally:
                if upstream:
                    upstream.close()
                writer.close()

    private_ip = socket.gethostbyname("site-egress")
    server = await asyncio.start_server(connect, private_ip, 3128, limit=8192)
    async with server:
        await server.serve_forever()


asyncio.run(main())
