#!/bin/bash
set -e

echo "Starting deployment..."

# 1. Extract
echo "Extracting files..."
mkdir -p /home/raspberry/ad_system
tar -xzf ad_system.tar.gz -C /home/raspberry/ad_system
if [ -f "start_kiosk.sh" ]; then
    echo "Updating start_kiosk.sh..."
    cp start_kiosk.sh /home/raspberry/ad_system/
fi

# 2. System Dependencies
echo "Installing system dependencies..."
sudo apt-get update

# Chromium and Firefox broken on Pi Zero W (ARMv6) due to NEON requirement.
# Utilizing Epiphany (GNOME Web) instead.
sudo apt-get install -y python3-pip python3-flask python3-sqlalchemy python3-flask-login unclutter python3-venv epiphany-browser

# 3. Python Setup
echo "Setting up Python virtual environment..."
cd /home/raspberry/ad_system
if [ ! -d "venv" ]; then
    python3 -m venv venv
fi
venv/bin/pip install -r requirements.txt

# 4. Services
echo "Configuring services..."
sudo cp ad_server.service /etc/systemd/system/
sudo cp ad_pir.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable ad_server.service
sudo systemctl enable ad_pir.service
sudo systemctl restart ad_server.service
sudo systemctl restart ad_pir.service

# 5. Kiosk
echo "Configuring Kiosk mode..."
chmod +x start_kiosk.sh
if ! grep -q "start_kiosk.sh" /home/raspberry/.bashrc; then
    echo "/home/raspberry/ad_system/start_kiosk.sh" >> /home/raspberry/.bashrc
fi

echo "Deployment Complete!"
