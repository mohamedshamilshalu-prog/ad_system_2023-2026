#!/bin/bash

# Prevent running in SSH or non-graphical env
if [ -n "$SSH_CLIENT" ] || [ -n "$SSH_TTY" ]; then
    echo "$(date): Skipping kiosk start in SSH session." >> /home/raspberry/kiosk_debug.log
    exit 0
fi
echo "$(date): Kiosk script started on $(tty)" >> /home/raspberry/kiosk_debug.log

# Disable screen sleep
xset s noblank
xset s off
xset -dpms

# Hide cursor (requires 'unclutter' package)
unclutter -idle 0.1 -root &

# Launch Chromium in Kiosk Mode
# Pointing to the local Flask server player route
# Launch Epiphany (GNOME Web) with Profile
# Disable WebKit compositing to prevent crashes on Pi Zero W (VC4)
export WEBKIT_DISABLE_COMPOSITING_MODE=1
export GDK_BACKEND=x11

while true; do
    echo "Starting Epiphany..."
    epiphany-browser --profile /home/raspberry/.config/epiphany-kiosk http://localhost:5000/player > /home/raspberry/epiphany.log 2>&1 &
    BROWSER_PID=$!
    
    (
        sleep 15
        export DISPLAY=:0
        xdotool search --onlyvisible --class epiphany windowactivate key F11
    ) &
    
    wait $BROWSER_PID
    echo "Epiphany exited/crashed. Restarting in 5s..."
    sleep 5
done
