import json
import re
from pathlib import Path
from urllib.parse import urlsplit

WAREHOUSE = {"id": "warehouse", "title": "Harbor Logistics warehouse", "mode": "warehouse",
             "url": "http://warehouse-app/warehouse", "hosts": []}


def https_host(url):
    parsed = urlsplit(url)
    host = parsed.hostname
    if (parsed.scheme != "https" or not host or parsed.netloc != host
            or not re.fullmatch(r"[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?", host)
            or "." not in host or not re.search(r"[a-z]", host.rsplit(".", 1)[-1])):
        raise ValueError("Only named HTTPS origins on port 443 are supported")
    return host


def load_targets(path):
    entries = json.loads(Path(path).read_text()) if path else [WAREHOUSE]
    if not isinstance(entries, list) or not entries:
        raise ValueError("Configure at least one streaming site")
    targets = {}
    for entry in entries:
        site = entry["id"]
        title = entry["title"].strip()
        if not re.fullmatch(r"[a-z0-9-]{1,40}", site) or site in targets or not title or len(title) > 100:
            raise ValueError("Site IDs must be unique and titles must fit within 100 characters")
        if entry.get("mode") == "warehouse":
            targets[site] = {**WAREHOUSE, "id": site, "title": title}
            continue
        allowed = entry.get("allowHosts", [])
        if not isinstance(allowed, list) or len(allowed) > 40:
            raise ValueError("Expected at most 40 additional HTTPS hosts")
        hosts = {https_host(entry["url"])}
        for host in allowed:
            if https_host(f"https://{host}") != host:
                raise ValueError("Use canonical hostnames in allowHosts")
            hosts.add(host)
        targets[site] = {"id": site, "title": title, "mode": "https", "url": entry["url"],
                         "hosts": sorted(hosts)}
    return targets
