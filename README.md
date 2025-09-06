# Marina One Tap Pro - Discord Temp Channels Bot

A Discord bot that automatically creates temporary voice channels when users join a designated channel.

## Features

- 🎯 Automatic temp channel creation
- 🔒 Channel locking/unlocking
- 🎥 Video control
- 🎮 Activity management
- 🔊 Soundboard control
- 👑 Ownership transfer
- 📊 Channel statistics

## Setup Instructions

### 1. Bot Permissions
Make sure your bot has these permissions:
- **Administrator** (recommended) OR
- **Manage Channels**
- **Move Members**
- **View Channels**
- **Send Messages**
- **Use Slash Commands**

### 2. Configuration
1. Set your bot token in `config.json`
2. Use the command `.v set-temp-channel <channel_id>` to set the main channel
3. The channel ID is the voice channel where users will join to create temp channels

### 3. Commands

#### Admin Commands
- `.v set-temp-channel <channel_id>` - Set the main channel for temp channel creation
- `.v status` - Check system status and permissions

#### User Commands
- `.v help` - Show available commands
- `.v lock` - Lock your temp channel
- `.v unlock` - Unlock your temp channel
- `.v hide` - Hide your temp channel
- `.v name <new_name>` - Rename your temp channel
- `.v limit <number>` - Set user limit for your channel
- `.v owner` - Show current channel owner information
- `.v claim` - Claim ownership if the current owner has left the server
- `.v transfer <@user>` - Transfer channel ownership

### New Features (v1.1.0)

#### Channel Ownership Management
- **`.v owner`** - Displays detailed information about the current channel owner including:
  - Owner's display name and avatar
  - Owner's user ID
  - Whether you are the current owner
  - Channel information

- **`.v claim`** - Allows any user in the channel to claim ownership when:
  - The current owner has left the server completely
  - The current owner is no longer in the channel
  - Automatically updates permissions and control panel
  - Sends confirmation message with new owner details

#### How Claim System Works
1. When a user leaves a temp channel, the system checks if they're still in the server
2. If the owner has left the server, other users can use `.v claim` to take ownership
3. The new owner gets full permissions and control over the channel
4. The control panel is automatically updated with the new owner's information

## Troubleshooting

### Problem: Temp channels are not being created

**Solution:**
1. Run `.v status` to check system status
2. Ensure bot has Administrator permissions
3. Verify the main channel ID is correct
4. Check console logs for error messages

### Problem: Bot shows permission errors

**Solution:**
1. Give the bot Administrator role
2. Or manually grant these permissions:
   - Manage Channels
   - Move Members
   - View Channels
   - Send Messages

### Problem: Users can't join temp channels

**Solution:**
1. Check channel permissions
2. Ensure the bot has proper permissions
3. Verify the channel category settings

## File Structure

```
├── index.js                 # Main bot file
├── config.json             # Bot configuration
├── tempChannels.json       # Temporary channels data
├── commands/               # Bot commands
│   ├── set-temp-channel.js
│   ├── status.js
│   └── ...
├── events/                 # Event handlers
│   ├── voiceStateUpdate.js
│   └── interactionCreate.js
└── utils/                  # Utility functions
    └── logger.js
```

## Installation

1. Install dependencies:
```bash
npm install
```

2. Configure your bot token in `config.json`

3. Run the bot:
```bash
node index.js
```

## Support

For support, contact the developer or check the console logs for detailed error messages.

## Version
Current version: 1.0.0 