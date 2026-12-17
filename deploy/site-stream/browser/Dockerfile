FROM mcr.microsoft.com/playwright/python:v1.57.0-noble
USER root
RUN apt-get update \
    && apt-get install -y --no-install-recommends x11vnc \
    && rm -rf /var/lib/apt/lists/* \
    && pip install --no-cache-dir playwright==1.57.0
WORKDIR /opt/site-stream
COPY browser.py egress.py ./
COPY policies.json /etc/chromium/policies/managed/site-stream.json
COPY policies.json /etc/opt/chrome/policies/managed/site-stream.json
ENV HOME=/tmp DISPLAY=:99
USER pwuser
CMD ["xvfb-run", "-a", "-s", "-screen 0 1366x768x24 -nolisten tcp", "python", "-u", "browser.py"]
