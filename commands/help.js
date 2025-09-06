const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    data: {
        name: 'help',
    },
    async execute(message, args, client) {
        // Define all commands (help data)
        const commands = [
            { name: '<a:__:1407414433596047492> .v help', value: '↪ Shows this list of available commands.' },
            { name: '<a:__:1407414433596047492> .v name', value: '↪ Change name your temp voice.' },
            { name: '<a:__:1407414433596047492> .v lock', value: '↪ Locks the voice channel to prevent other members from joining.' },
            { name: '<a:__:1407414433596047492> .v unlock', value: '↪ Unlocks the voice channel to allow everyone to join.' },
            { name: '<a:__:1407414433596047492> .v premit <@member> [id]', value: '↪ Grants a specific member permission to join the channel even if it\'s locked.' },
            { name: '<a:__:1407414433596047492> .v permall', value: '↪ Grants all members currently in the channel permission to join.' },
            { name: '<a:__:1407414433596047492> .v limit <number>', value: '↪ Sets a maximum limit on the number of members who can join the channel.' },
            { name: '<a:__:1407414433596047492> .v reject <@member> [id]', value: '↪ Kicks a member from the channel and prevents them from joining again.' },
            { name: '<a:__:1407414433596047492> .v owner', value: '↪ Shows the current channel owner information.' },
            { name: '<a:__:1407414433596047492> .v claim', value: '↪ Claims ownership of the channel if the current owner has left the server.' },
            { name: '<a:__:1407414433596047492> .v transfer <@member> [id]', value: '↪ Transfers ownership of the channel to another member.' },
            { name: '<a:__:1407414433596047492> .v co-owner-add <@member>', value: '↪ Adds a co-owner to help manage the channel.' },
            { name: '<a:__:1407414433596047492> .v co-owner-remove <@member>', value: '↪ Removes a co-owner from the channel.' },
            { name: '<a:__:1407414433596047492> .v sb <on|off>', value: '↪ Enables or disables the Soundboard in the channel.' },
            { name: '<a:__:1407414433596047492> .v activity <on|off>', value: '↪ Enables or disables Embedded Activities in the channel.' },
            { name: '<a:__:1407414433596047492> .v vedio <on|off>', value: '↪ Enables or disables video and live streaming in the channel.' },
            { name: '<a:__:1407414433596047492> .v set-channel-log #channel', value: '↪ Sets the log channel for tracking all channel activities (Admin only).' },
            { name: '<a:__:1407414433596047492> .v bl <@member> [id]', value: '↪ Adds a member to the blacklist, preventing them from joining your temporary channels.' },
            { name: '<a:__:1407414433596047492> .v bl-remove <@member> [id]', value: '↪ Removes a member from the blacklist.' },
            { name: '<a:__:1407414433596047492> .v bl-list', value: '↪ Shows the list of users you blacklisted from YOUR channels only.' },
            { name: '<a:__:1407414433596047492> .v reject-channel <#channel>', value: '↪ Sets a channel where blacklisted users will be moved (Admin only).' },
        ];

        const pageSize = 10;
        const totalPages = Math.max(1, Math.ceil(commands.length / pageSize));
        const page = 0; // first page
        const slice = commands.slice(page * pageSize, page * pageSize + pageSize);

        const helpEmbed = new EmbedBuilder()
            .setColor('#b500ba')
            .setTitle('<a:pnl_danceUwU:1407325831419924582> One Tap Voice Channel Commands')
            .setDescription('Here is a list of all commands you can use in temporary voice channels.')
            .addFields(slice.map(c => ({ name: c.name, value: c.value, inline: false })))
            .setFooter({ text: `Page ${page + 1}/${totalPages}` });

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`help:prev:${page}`).setEmoji('<a:60622hellokittydance:1407182117468639303>').setStyle(ButtonStyle.Secondary).setDisabled(page === 0),
            new ButtonBuilder().setCustomId(`help:next:${page}`).setEmoji('<a:60622hellokittydance:1407182117468639303>').setStyle(ButtonStyle.Secondary).setDisabled(page >= totalPages - 1)
        );

        return message.reply({ embeds: [helpEmbed], components: [row] });
    },
};
