
const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  PermissionsBitField,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle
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

let CARGO_VERIFICADO = "1579024318724186214";
let CANAL_LOGS = "1576883686891061339";

const padrao = {
  nome: "Verificação",
  mensagem: "Clique no botão abaixo para se verificar.",
  botao: "Verificar",
  emoji: "🔐",
  thumbnail: "",
  banner: ""
};

let config = { ...padrao };

client.once("ready", () => {
  console.log(`Bot conectado: ${client.user.tag}`);
});

function embedVerificacao() {
  const embed = new EmbedBuilder()
    .setTitle(`${config.emoji} ${config.nome}`)
    .setDescription(config.mensagem)
    .setColor("#8000FF");

  if (config.thumbnail) embed.setThumbnail(config.thumbnail);
  if (config.banner) embed.setImage(config.banner);

  return embed;
}

function botoesVerificacao() {
  const botao = new ButtonBuilder()
    .setCustomId("verificar")
    .setLabel(config.botao)
    .setStyle(ButtonStyle.Success);

  return new ActionRowBuilder().addComponents(botao);
}

function painelConfig() {
  const embed = new EmbedBuilder()
    .setTitle("⚙️ Painel de Configuração")
    .setDescription(
      "Personalize seu bot usando os botões abaixo!\n\n" +
      `**Nome:** ${config.nome}\n` +
      `**Botão:** ${config.botao}\n` +
      `**Cargo:** ${CARGO_VERIFICADO}\n` +
      `**Canal de logs:** ${CANAL_LOGS}\n` +
      `**Thumbnail:** ${config.thumbnail ? "Configurada" : "Não configurada"}\n` +
      `**Banner:** ${config.banner ? "Configurado" : "Não configurado"}`
    )
    .setColor("#8000FF")
    .setFooter({ text: "Painel de Administração • Versão 1.0" });

  if (config.thumbnail) embed.setThumbnail(config.thumbnail);
  if (config.banner) embed.setImage(config.banner);

  const botoes = [
    ["cfg_nome", "✏️ Nome do Bot"],
    ["cfg_foto", "🖼️ Foto do Bot"],
    ["cfg_thumb", "🌆 Thumbnail"],
    ["cfg_banner", "🎨 Banner"],
    ["cfg_msg", "📝 Mensagem"],
    ["cfg_botao", "🔘 Texto do Botão"],
    ["cfg_cargo", "🛡️ Cargo Verificado"],
    ["cfg_logs", "📋 Canal de Registros"],
    ["cfg_reset", "♻️ Restaurar Padrões"]
  ];

  const linhas = [];

  for (let i = 0; i < botoes.length; i += 2) {
    const linha = new ActionRowBuilder();

    for (const [id, label] of botoes.slice(i, i + 2)) {
      linha.addComponents(
        new ButtonBuilder()
          .setCustomId(id)
          .setLabel(label)
          .setStyle(
            id === "cfg_reset"
              ? ButtonStyle.Danger
              : ButtonStyle.Secondary
          )
      );
    }

    linhas.push(linha);
  }

  return { embeds: [embed], components: linhas };
}

// COMANDOS
client.on("messageCreate", async (message) => {
  if (message.author.bot || !message.guild) return;

  const comando = message.content.toLowerCase().trim();

  if (!["!painel", "!verificados", "!painelconfig"].includes(comando)) {
    return;
  }

  if (!message.member.permissions.has(
    PermissionsBitField.Flags.Administrator
  )) {
    return message.reply(
      "❌ Apenas administradores podem usar esse comando."
    );
  }

  // PAINEL DE VERIFICAÇÃO
  if (comando === "!painel") {
    return message.channel.send({
      embeds: [embedVerificacao()],
      components: [botoesVerificacao()]
    });
  }

  // PAINEL DE CONFIGURAÇÃO
  if (comando === "!painelconfig") {
    return message.channel.send(painelConfig());
  }

  // LISTA DE VERIFICADOS
  if (comando === "!verificados") {
    const canal = message.guild.channels.cache.get(CANAL_LOGS);

    if (!canal || !canal.isTextBased()) {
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

    if (!registros.length) {
      return message.reply(
        "Nenhuma verificação encontrada nos últimos 100 registros."
      );
    }

    const embed = new EmbedBuilder()
      .setTitle("📋 Membros verificados")
      .setDescription(
        `**Registros encontrados:** ${registros.length}\n\n` +
        registros.slice(0, 15).join("\n\n")
      )
      .setColor("#8000FF");

    return message.channel.send({ embeds: [embed] });
  }
});

// INTERAÇÕES
client.on("interactionCreate", async (interaction) => {

  // BOTÃO DE VERIFICAÇÃO
  if (interaction.isButton() &&
      interaction.customId === "verificar") {

    const cargo = interaction.guild.roles.cache.get(CARGO_VERIFICADO);

    if (!cargo) {
      return interaction.reply({
        content: "❌ Cargo de verificação não encontrado.",
        ephemeral: true
      });
    }

    const membro = await interaction.guild.members.fetch(
      interaction.user.id
    );

    await membro.roles.add(cargo);

    await interaction.reply({
      content: "✅ Você foi verificado com sucesso!",
      ephemeral: true
    });

    const canal = interaction.guild.channels.cache.get(CANAL_LOGS);

    if (canal && canal.isTextBased()) {
      canal.send({
        embeds: [
          new EmbedBuilder()
            .setTitle("Nova verificação")
            .setDescription(
              `Usuário: ${interaction.user.tag}\nID: ${interaction.user.id}`
            )
            .setColor("#8000FF")
            .setTimestamp()
        ]
      });
    }

    return;
  }

  // ADMINISTRAÇÃO DO PAINEL
  if (interaction.isButton() &&
      interaction.customId.startsWith("cfg_")) {

    if (!interaction.memberPermissions?.has(
      PermissionsBitField.Flags.Administrator
    )) {
      return interaction.reply({
        content: "❌ Apenas administradores podem configurar.",
        ephemeral: true
      });
    }

    const id = interaction.customId;

    if (id === "cfg_reset") {
      config = { ...padrao };
      return interaction.update(painelConfig());
    }

    const campos = {
      cfg_nome: ["Alterar nome do bot", "Digite o nome do bot", "nome"],
      cfg_foto: ["Alterar foto do bot", "Cole o link da imagem", "foto"],
      cfg_thumb: ["Alterar Thumbnail", "Cole o link da imagem", "thumb"],
      cfg_banner: ["Alterar Banner", "Cole o link da imagem", "banner"],
      cfg_msg: ["Alterar mensagem", "Digite a mensagem de verificação", "msg"],
      cfg_botao: ["Alterar texto do botão", "Digite o texto do botão", "botao"],
      cfg_cargo: ["Configurar cargo", "Digite o ID do cargo", "cargo"],
      cfg_logs: ["Configurar canal de registros", "Digite o ID do canal", "logs"]
    };

    const [titulo, pergunta, campo] = campos[id];

    const modal = new ModalBuilder()
      .setCustomId(`modal_${campo}`)
      .setTitle(titulo);

    const input = new TextInputBuilder()
      .setCustomId("valor")
      .setLabel(pergunta)
      .setStyle(
        campo === "msg" ? TextInputStyle.Paragraph : TextInputStyle.Short
      )
      .setRequired(true)
      .setMaxLength(campo === "msg" ? 1000 : 100);

    modal.addComponents(
      new ActionRowBuilder().addComponents(input)
    );

    return interaction.showModal(modal);
  }

  // RECEBER CONFIGURAÇÕES
  if (interaction.isModalSubmit() &&
      interaction.customId.startsWith("modal_")) {

    if (!interaction.memberPermissions?.has(
      PermissionsBitField.Flags.Administrator
    )) {
      return interaction.reply({
        content: "❌ Sem permissão.",
        ephemeral: true
      });
    }

    const campo = interaction.customId.replace("modal_", "");
    const valor = interaction.fields.getTextInputValue("valor").trim();

    if (!valor) {
      return interaction.reply({
        content: "❌ Digite um valor válido.",
        ephemeral: true
      });
    }

    if (["foto", "thumb", "banner"].includes(campo)) {
      try {
        const url = new URL(valor);
        if (!["http:", "https:"].includes(url.protocol)) throw new Error();
      } catch {
        return interaction.reply({
          content: "❌ Envie um link HTTP ou HTTPS válido.",
          ephemeral: true
        });
      }
    }

    if (campo === "nome") {
      config.nome = valor;
    } else if (campo === "foto") {
      try {
        await client.user.setAvatar(valor);
      } catch {
        return interaction.reply({
          content: "❌ Não consegui alterar a foto do bot. Verifique o link.",
          ephemeral: true
        });
      }
    } else if (campo === "thumb") {
      config.thumbnail = valor;
    } else if (campo === "banner") {
      config.banner = valor;
    } else if (campo === "msg") {
      config.mensagem = valor;
    } else if (campo === "botao") {
      config.botao = valor;
    } else if (campo === "cargo") {
      const cargo = interaction.guild.roles.cache.get(valor);

      if (!cargo) {
        return interaction.reply({
          content: "❌ ID de cargo não encontrado.",
          ephemeral: true
        });
      }

      CARGO_VERIFICADO = valor;
    } else if (campo === "logs") {
      const canal = interaction.guild.channels.cache.get(valor);

      if (!canal || !canal.isTextBased()) {
        return interaction.reply({
          content: "❌ Canal não encontrado.",
          ephemeral: true
        });
      }

      CANAL_LOGS = valor;
    }

    return interaction.reply({
      content: "✅ Configuração atualizada com sucesso!",
      ephemeral: true
    });
  }
});

if (!TOKEN) {
  console.error("Configure a variável DISCORD_TOKEN.");
} else {
  client.login(TOKEN);
}
  
