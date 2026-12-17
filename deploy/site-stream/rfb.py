"""Forward the noVNC RFB 3.8 client messages supported by the demo."""
import struct

VERSION = b"RFB 003.008\n"
# Printable keys, navigation, editing and Shift. Suppress Ctrl, Alt, Super,
# function keys and the menu key before the events reach the remote display.
EDITING_KEYS = {0xff08, 0xff09, 0xff0d, 0xff50, 0xff51, 0xff52, 0xff53,
                0xff54, 0xff55, 0xff56, 0xff57, 0xffff, 0xffe1, 0xffe2}
MESSAGE_LENGTH = {0: 20, 3: 10, 4: 8, 5: 6, 150: 10}
DISABLED_ENCODINGS = {-258, -308, -316}  # extended key, desktop resize, extended pointer


class ClientMessages:
    def __init__(self):
        self.pending = bytearray()
        self.handshake = [VERSION, b"\x01", b"\x01"]
        self.ready = False
        self.pointer = None

    def receive(self, data):
        self.pending.extend(data)
        output = bytearray()
        activity = False
        while self.pending:
            if self.handshake:
                expected = self.handshake[0]
                if len(self.pending) < len(expected):
                    break
                message = self.consume(len(expected))
                if message != expected:
                    # The ClientInit shared flag may also be zero.
                    if len(self.handshake) != 1 or message != b"\x00":
                        raise ValueError("Unexpected RFB handshake")
                output.extend(message)
                self.handshake.pop(0)
                continue

            kind = self.pending[0]
            if kind == 2:
                if len(self.pending) < 4:
                    break
                count = struct.unpack_from(">H", self.pending, 2)[0]
                if count > 128:
                    raise ValueError("Too many RFB encodings")
                length = 4 + count * 4
            elif kind == 6:
                if len(self.pending) < 8:
                    break
                count = struct.unpack_from(">i", self.pending, 4)[0]
                if abs(count) > 4096:
                    raise ValueError("RFB clipboard exceeds limit")
                length = 8 + abs(count)
            else:
                length = MESSAGE_LENGTH.get(kind)
                if length is None:
                    raise ValueError("Unsupported RFB message")
            if len(self.pending) < length:
                break
            message = self.consume(length)
            if kind == 2:
                encodings = [encoding for (encoding,) in struct.iter_unpack(">i", message[4:])
                             if encoding not in DISABLED_ENCODINGS]
                message = struct.pack(">BBH", 2, 0, len(encodings))
                message += b"".join(struct.pack(">i", encoding) for encoding in encodings)
            if kind == 6:
                continue
            if kind == 3:
                self.ready = True
            if kind == 4:
                key = struct.unpack_from(">I", message, 4)[0]
                if not (32 <= key <= 126 or 160 <= key <= 255 or key in EDITING_KEYS
                        or 0x01000100 <= key <= 0x0110ffff):
                    continue
                activity = True
            if kind == 5:
                message[1] &= 0b01111001  # left button and wheel directions
                activity |= message != self.pointer
                self.pointer = message
            output.extend(message)
        return output, activity

    def consume(self, length):
        message = self.pending[:length]
        del self.pending[:length]
        return message
