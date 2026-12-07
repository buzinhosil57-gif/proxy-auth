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
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const TOKEN = process.env.DISCORD_TOKEN;
const CARGO_VERIFICADO = "1579024318724186214";
const CANAL_LOGS = "1576883686891061339";

client.once("ready", () => {
  console.log(`Bot conectado: ${client.user.tag}`);
});

// COMANDOS
client.on("messageCreate", async (message) => {
  if (message.author.bot || !message.guild) return;

  const comando = message.content.toLowerCase();

  if (comando !== "!painel" && comando !== "!verificados") return;

  if (!message.member.permissions.has(
    PermissionsBitField.Flags.Administrator
  )) {
    return message.reply("❌ Apenas administradores podem usar esse comando.");
  }

  // PAINEL DE VERIFICAÇÃO
  if (comando === "!painel") {
    const embed = new EmbedBuilder()
      .setTitle("🔐 Verificação")
      .setDescription("Clique no botão abaixo para se verificar.")
      .setColor("Green");

    const botao = new ButtonBuilder()
      .setCustomId("verificar")
      .setLabel("Verificar")
      .setStyle(ButtonStyle.Success);

    const linha = new ActionRowBuilder().addComponents(botao);

    return message.channel.send({
      embeds: [embed],
      components: [linha]
    });
  }

  // LISTA DE VERIFICADOS
  if (comando === "!verificados") {
    const canal = message.guild.channels.cache.get(CANAL_LOGS);

    if (!canal) {
      return message.reply("❌ Canal de logs não encontrado.");
    }

    const mensagens = await canal.messages.fetch({ limit: 100 });

    const registros = [];

    for (const msg of mensagens.values()) {
      const embed = msg.embeds[0];

      if (!embed || embed.title !== "Nova verificação") continue;

      const descricao = embed.description || "";
      const usuario = descricao.match(/Usuário: (.+)/);
      const id = descricao.match(/ID: (\d+)/);

      if (usuario && id) {
        registros.push(
          `👤 ${usuario[1]}\n🆔 ${id[1]}\n📅 ${msg.createdAt.toLocaleString("pt-BR")}`
        );
      }
    }

    if (registros.length === 0) {
      return message.reply("Nenhuma verificação encontrada nos últimos 100 registros do canal.");
    }

    const embed = new EmbedBuilder()
      .setTitle("📋 Membros verificados")
      .setDescription(
        `**Registros encontrados:** ${registros.length}\n\n` +
        registros.slice(0, 15).join("\n\n")
      )
      .setColor("Blue");

    return message.channel.send({ embeds: [embed] });
  }
});

// BOTÃO DE VERIFICAÇÃO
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

    const membro = await interaction.guild.members.fetch(interaction.user.id);

    await membro.roles.add(cargo);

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
            .setDescription(
              `Usuário: ${interaction.user.tag}\nID: ${interaction.user.id}`
            )
            .setTimestamp()
        ]
      });
    }
  }
});

if (!TOKEN) {
  console.error("Configure a variável DISCORD_TOKEN.");
} else {
  client.login(TOKEN);
}
