#!/bin/zsh
# Stops and removes the Paper Lens background service. Turns off the public link. Your notebook in ~/PaperLens/data is kept.
LABEL="com.paperlens.server"
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null && echo "Stopped Paper Lens." || echo "Paper Lens wasn't running."
[ -x "$(dirname "$0")/funnel.sh" ] && "$(dirname "$0")/funnel.sh" off 2>/dev/null
rm -f "$HOME/Library/LaunchAgents/$LABEL.plist" && echo "Removed the background service. Your notebook is still in ~/PaperLens/data."
