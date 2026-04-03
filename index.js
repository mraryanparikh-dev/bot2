const {
    Client,
    GatewayIntentBits,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    PermissionsBitField,
    MessageFlags,
    Partials,
    ChannelType
} = require("discord.js");

const transcripts = require("discord-html-transcripts");
const fs = require("fs");

const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.DirectMessages],
    partials: [Partials.Channel]
});

/* --- CONFIGURATION --- */
const TOKEN = process.env.TOKEN;
const GUILD_ID = "1425973312588091394"; 
const LOG_CHANNEL = "1426361757600976906"; 
const VOUCH_LOG_CHANNEL = "1478863092162236436"; 
const MY_DISCORD_ID = "1406626843129548952"; 
const REQUIRED_MESSAGES = 15;

const SETUP_GIF = "https://cdn.discordapp.com/attachments/1488665794437972080/1489641325761663077/togif.gif?ex=69d12818&is=69cfd698&hm=964b69ad59b4895a79fcc49d9f372754c61b683c4523157c3191065e17861e87&";
/* --- MANUAL GAME CONFIGURATION --- */
// Paste your Category IDs inside the quotes for "categoryId"
let GAMES = {
    "Anime Paradox": { short: "AP", emoji: "🌀", helperRole: "1489641789257421070", categoryId: "1426933866500984953" },
    "Anime Guardians": { short: "AG", emoji: "🛡️", helperRole: "1478210688382931015", categoryId: "1426933929600090164" },
    "Anime Last Stand": { short: "ALS", emoji: "🏆", helperRole: "1426360080957309048", categoryId: "1426933972742570024" },
    "Anime Crusaders": { short: "AC", emoji: "⚔️", helperRole: "1467638507039358996", categoryId: "1468364272672313344" },
    "Universal Tower Defense": { short: "UTD", emoji: "🏰", helperRole: "1471744718525304883", categoryId: "1471742716688859210" },
    "Anime Vanguards": { short: "AV", emoji: "🚩", helperRole: "1449912141158158378", categoryId: "1445940176311418941" },
    "Sailor Piece": { short: "SP", emoji: "🌊", helperRole: "1486146132307611739", categoryId: "1487692515560783996" },
    "Bizarre Lineage": { short: "BL", emoji: "🧬", helperRole: "1478517278772559872", categoryId: "1478517558226456701" }
};

/* --- DATA PERSISTENCE --- */
let messageCounts = {};
let helperStats = {};
let activeTickets = {}; 

const loadData = () => {
    try {
        if (fs.existsSync("./helperStats.json")) helperStats = JSON.parse(fs.readFileSync("./helperStats.json", "utf8"));
        if (fs.existsSync("./counts.json")) messageCounts = JSON.parse(fs.readFileSync("./counts.json", "utf8"));
    } catch (e) { console.log("📦 Data initialized."); }
};
loadData();

function saveAllData() {
    fs.writeFileSync("./helperStats.json", JSON.stringify(helperStats, null, 2));
    fs.writeFileSync("./counts.json", JSON.stringify(messageCounts, null, 2));
}

client.once("ready", () => {
    console.log(`✅ Crimson Wrath Online: ${client.user.tag}`);
});

/* --- MESSAGE TRACKING & SETUP --- */
client.on("messageCreate", async message => {
    if (message.author.bot || !message.guild) return;

    if (message.content === "!setup" && message.author.id === MY_DISCORD_ID) {
        const embed = new EmbedBuilder()
            .setTitle("🛑 **CRIMSON WRATH | PREMIUM CARRIES** 🛑")
            .setDescription(
                "### ⚔️ **Welcome to the Hub of Excellence**\n" +
                "Elevate your gameplay with the most reliable carry service in the multiverse. " +
                "Our elite helpers are standing by to ensure your victory.\n\n" +
                "**Why Choose Crimson?**\n" +
                "🚀 **Instant Response** • Priority queue for active members.\n" +
                "💎 **Guaranteed Results** • 100% success rate on goals.\n" +
                "🛡️ **Secure Sessions** • Private, monitored ticket channels."
            )
            .addFields(
                { name: "✨ **How to Begin**", value: "Select your game from the menu below to open a private ticket.", inline: false },
                { name: "📊 **Current Status**", value: "🟢 **System Online** | ⚡ **Helpers Active**", inline: true }
            )
            .setImage(SETUP_GIF)
            .setColor("#990000")
            .setFooter({ text: "Crimson Wrath • Power. Precision. Results.", iconURL: client.user.displayAvatarURL() })
            .setTimestamp();

        const menu = new StringSelectMenuBuilder()
            .setCustomId("select_game")
            .setPlaceholder("🎯 Choose your battlefield...")
            .addOptions(Object.entries(GAMES).map(([name, data]) => ({
                label: name,
                value: name,
                description: `Request help for ${name}`,
                emoji: data.emoji 
            })));

        await message.channel.send({ embeds: [embed], components: [new ActionRowBuilder().addComponents(menu)] });
        return await message.delete().catch(() => {});
    }

    messageCounts[message.author.id] = (messageCounts[message.author.id] || 0) + 1;
});

/* --- INTERACTION LOGIC --- */
client.on("interactionCreate", async interaction => {
    try {
        if (interaction.isStringSelectMenu() && interaction.customId === "select_game") {
            const count = messageCounts[interaction.user.id] || 0;
            if (interaction.user.id !== MY_DISCORD_ID && count < REQUIRED_MESSAGES) {
                return interaction.reply({ content: `❌ Access Denied. You need 15 messages (You have ${count}).`, flags: [MessageFlags.Ephemeral] });
            }
            const game = interaction.values[0];
            const modal = new ModalBuilder().setCustomId(`modal_${game}`).setTitle(`Crimson Request: ${game}`);
            modal.addComponents(
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("goal").setLabel("What is your goal?").setStyle(TextInputStyle.Paragraph).setRequired(true)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("join").setLabel("Username / Private Code").setStyle(TextInputStyle.Short).setRequired(true))
            );
            return await interaction.showModal(modal);
        }

        if (interaction.isModalSubmit()) {
            await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });
            const game = interaction.customId.replace("modal_", "");
            const data = GAMES[game];

            // Use manually assigned Category ID
            const channel = await interaction.guild.channels.create({
                name: `🎫-${data.short}-${interaction.user.username}`,
                parent: data.categoryId, 
                topic: `Creator:${interaction.user.id} | Helper:None | Vouched:False`,
                permissionOverwrites: [
                    { id: interaction.guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
                    { id: interaction.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
                    { id: data.helperRole, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] }
                ]
            });

            activeTickets[channel.id] = { creatorId: interaction.user.id, helperId: null, vouched: false };
            
            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId("claim").setLabel("Claim").setStyle(ButtonStyle.Success),
                new ButtonBuilder().setCustomId("vouch_btn").setLabel("Submit Vouch").setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId("unclaim").setLabel("Unclaim").setStyle(ButtonStyle.Secondary),
                new ButtonBuilder().setCustomId("close_btn").setLabel("Close").setStyle(ButtonStyle.Danger)
            );

            const embed = new EmbedBuilder()
                .setTitle(`${data.emoji} New Request: ${game}`)
                .addFields(
                    { name: "👤 Requester", value: `<@${interaction.user.id}>`, inline: true },
                    { name: "🎯 Goal", value: interaction.fields.getTextInputValue("goal") },
                    { name: "🔑 Join Info", value: `\`${interaction.fields.getTextInputValue("join")}\`` }
                )
                .setColor("#990000").setTimestamp();

            await channel.send({ content: `<@&${data.helperRole}>`, embeds: [embed], components: [row] });
            return await interaction.editReply(`✅ Ticket created: ${channel}`);
        }

        if (interaction.isButton()) {
            let ticket = activeTickets[interaction.channel.id];
            if (!ticket && interaction.channel.topic) {
                const parts = interaction.channel.topic.split(" | ");
                ticket = { 
                    creatorId: parts[0].split(":")[1], 
                    helperId: parts[1].split(":")[1] === "None" ? null : parts[1].split(":")[1],
                    vouched: parts[2].split(":")[1] === "True"
                };
                activeTickets[interaction.channel.id] = ticket;
            }

            if (!ticket) return interaction.reply({ content: "Error: Ticket data lost.", flags: [MessageFlags.Ephemeral] });

            if (interaction.customId === "claim") {
                if (interaction.user.id === ticket.creatorId) return interaction.reply({ content: "❌ You can't claim your own ticket.", flags: [MessageFlags.Ephemeral] });
                if (ticket.helperId) return interaction.reply({ content: "❌ Already claimed.", flags: [MessageFlags.Ephemeral] });
                
                ticket.helperId = interaction.user.id;
                await interaction.channel.setTopic(`Creator:${ticket.creatorId} | Helper:${ticket.helperId} | Vouched:${ticket.vouched ? "True" : "False"}`);
                return await interaction.reply(`🤝 <@${interaction.user.id}> has claimed this session!`);
            }

            if (interaction.customId === "unclaim") {
                if (interaction.user.id !== ticket.helperId) return interaction.reply({ content: "❌ Only the claimer can unclaim.", flags: [MessageFlags.Ephemeral] });
                ticket.helperId = null;
                await interaction.channel.setTopic(`Creator:${ticket.creatorId} | Helper:None | Vouched:${ticket.vouched ? "True" : "False"}`);
                return await interaction.reply("⚠️ Ticket is back in the queue.");
            }

            if (interaction.customId === "vouch_btn") {
                if (interaction.user.id !== ticket.creatorId) return interaction.reply({ content: "❌ Only the creator can vouch.", flags: [MessageFlags.Ephemeral] });
                if (!ticket.helperId) return interaction.reply({ content: "❌ Wait for a helper to claim first!", flags: [MessageFlags.Ephemeral] });
                
                const menu = new StringSelectMenuBuilder().setCustomId("vouch_rating").setPlaceholder("⭐ Rate the Carry")
                    .addOptions([{label:"5⭐ Excellent",value:"5"},{label:"4⭐ Good",value:"4"},{label:"3⭐ Average",value:"3"}]);
                return await interaction.reply({ content: "Rate your helper to unlock the Close button:", components: [new ActionRowBuilder().addComponents(menu)], flags: [MessageFlags.Ephemeral] });
            }

            if (interaction.customId === "close_btn") {
                if (ticket.helperId && !ticket.vouched) {
                    return interaction.reply({ content: "⚠️ **Security Lock:** The creator must submit a vouch before this ticket can be closed.", flags: [MessageFlags.Ephemeral] });
                }
                await interaction.reply("🔒 Closing ticket and generating transcript...");
                return autoClose(interaction.channel);
            }
        }

        if (interaction.isStringSelectMenu() && interaction.customId === "vouch_rating") {
            const ticket = activeTickets[interaction.channel.id];
            const rating = parseInt(interaction.values[0]);
            const helperId = ticket.helperId;

            if (helperId) {
                if (!helperStats[helperId]) helperStats[helperId] = { count: 0 };
                helperStats[helperId].count++;
                saveAllData();
                ticket.vouched = true;
                await interaction.channel.setTopic(`Creator:${ticket.creatorId} | Helper:${ticket.helperId} | Vouched:True`);

                const logChan = interaction.guild.channels.cache.get(VOUCH_LOG_CHANNEL);
                if (logChan) {
                    const helperUser = await client.users.fetch(helperId);
                    const vEmbed = new EmbedBuilder().setTitle("⭐".repeat(rating) + " NEW VOUCH").setAuthor({ name: `Helper: ${helperUser.username}` }).setColor("#00FF88").setTimestamp();
                    await logChan.send({ embeds: [vEmbed] });
                }
            }
            return await interaction.update({ content: "✅ Thank you! Vouch submitted. Ticket can now be closed.", components: [] });
        }
    } catch (err) { console.error(err); }
});

async function autoClose(channel) {
    try {
        const log = channel.guild.channels.cache.get(LOG_CHANNEL);
        if (log) {
            const trans = await transcripts.createTranscript(channel);
            await log.send({ content: `📄 **Transcript for:** ${channel.name}`, files: [trans] });
        }
        delete activeTickets[channel.id];
        setTimeout(() => channel.delete().catch(() => {}), 2000);
    } catch (e) {}
}

client.login(TOKEN);
