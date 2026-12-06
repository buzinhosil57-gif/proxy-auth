
const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  PermissionsBitField
} = require("discord.js");

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const TOKEN = process.env.DISCORD_TOKEN;
const CARGO_VERIFICADO = "COLOQUE_O_ID_DO_CARGO";
const CANAL_LOGS = "COLOQUE_O_ID_DO_CANAL_DE_LOGS";

client.once("ready", () => {
  console.log(`Bot conectado: ${client.user.tag}`);
});

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isButton()) return;

  if (interaction.customId === "verificar") {
    const cargo = interaction.guild.roles.cache.get(CARGO_VERIFICADO);

    if (!cargo) {
      return interaction.reply({
        content: "Cargo de verificação não encontrado.",
        ephemeral: true
      });
    }

    if (interaction.member.roles.cache.has(cargo.id)) {
      return interaction.reply({
        content: "Você já está verificado!",
        ephemeral: true
      });
    }

    await interaction.member.roles.add(cargo);

    await interaction.reply({
      content: "✅ Você foi verificado com sucesso!",
      ephemeral: true
    });

    const canal = interaction.guild.channels.cache.get(CANAL_LOGS);

    if (canal) {
      canal.send({
        embeds: [
          new EmbedBuilder()
            .setTitle("Nova verificação")
            .setDescription(`Usuário: ${interaction.user.tag}\nID: ${interaction.user.id}`)
            .setTimestamp()
        ]
      });
    }
  }
});

client.on("messageCreate", async (message) => {
  if (!message.guild || !message.member) return;
  if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) return;
  if (message.content !== "!painel") return;

  const embed = new EmbedBuilder()
    .setTitle("PROXY AUTH")
    .setDescription("Clique no botão abaixo para verificar sua conta.");

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("verificar")
      .setLabel("VERIFICAR")
      .setStyle(ButtonStyle.Success)
  );

  await message.channel.send({
    embeds: [embed],
    components: [row]
  });
});

if (!TOKEN) {
  console.error("Configure a variável DISCORD_TOKEN.");
} else {
  client.login(TOKEN);
    }
    
