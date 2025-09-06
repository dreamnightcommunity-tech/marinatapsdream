# Changelog

All notable changes to this project will be documented in this file.

## [1.1.0] - 2024-01-XX

### Added
- **New Command: `.v owner`** - Shows detailed information about the current channel owner
  - Displays owner's name, avatar, and user ID
  - Shows whether the current user is the owner
  - Provides channel information
  - Beautiful embed with owner details

- **New Command: `.v claim`** - Allows users to claim ownership of abandoned channels
  - Can only be used when the current owner has left the server
  - Automatically updates channel permissions
  - Refreshes the control panel with new owner information
  - Sends confirmation message with ownership details
  - Logs the ownership transfer for tracking

### Enhanced
- **Updated Help System** - Added new commands to the help menu
- **Improved Documentation** - Updated README.md with new features
- **Better Error Handling** - More robust error messages for ownership operations

### Technical Improvements
- **Permission Management** - Better handling of channel permissions during ownership changes
- **Data Integrity** - Improved validation of ownership data
- **Logging** - Enhanced logging for ownership-related activities

### Files Modified
- `commands/owner.js` (NEW)
- `commands/claim.js` (NEW)
- `commands/help.js` (UPDATED)
- `README.md` (UPDATED)
- `CHANGELOG.md` (NEW)

## [1.0.0] - Initial Release

### Features
- Automatic temporary voice channel creation
- Channel locking/unlocking system
- Video and activity controls
- Soundboard management
- Ownership transfer functionality
- Channel statistics and logging
- Comprehensive help system
