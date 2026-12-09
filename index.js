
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
  TextInputStyle,
  SlashCommandBuilder,
  REST,
  Routes,
  AttachmentBuilder
} = require("discord.js");

const fs = require("fs");

const TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const ARQUIVO = "./auth-security-data.json";

function carregarDados() {
  try {
    if (fs.existsSync(ARQUIVO)) {
      return JSON.parse(fs.readFileSync(ARQUIVO, "utf8"));
    }
  } catch (erro) {
    console.error("Erro ao carregar dados:", erro);
  }

  return { servidores: {} };
}

let banco = carregarDados();

function salvarDados() {
  fs.writeFileSync(ARQUIVO, JSON.stringify(banco, null, 2));
}

const padrao = {
  nome: "Verificação",
  mensagem: "Clique no botão abaixo para se verificar.",
  botao: "Verificar",
  emoji: "🔐",
  thumbnail: "",
  banner: "",
  tamanho: "medio",
  ocultarMensagem: false,
  cargo: "",
  logs: ""
};

function servidor(id) {
  if (!banco.servidores[id]) {
    banco.servidores[id] = {
      config: { ...padrao },
      registros: []
    };
    salvarDados();
  }

  return banco.servidores[id];
}

function configGuild(id) {
  return servidor(id).config;
}

function administrador(interaction) {
  return interaction.memberPermissions?.has(
    PermissionsBitField.Flags.Administrator
  );
}

function embedVerificacao(guildId) {
  const config = configGuild(guildId);

  const embed = new EmbedBuilder()
    .setTitle(`${config.emoji} ${config.nome}`)
    .setDescription(config.mensagem)
    .setColor("#8000FF");

  if (config.tamanho === "medio") {
    embed.addFields({
      name: "📌 Como funciona?",
      value: "Clique no botão abaixo para concluir sua verificação."
    });
  }

  if (config.tamanho === "grande") {
    embed.addFields(
      { name: "Etapa 1", value: "Leia as instruções." },
      { name: "Etapa 2", value: "Clique no botão." },
      { name: "Etapa 3", value: "Seu acesso será liberado." }
    );
  }

  if (config.thumbnail) embed.setThumbnail(config.thumbnail);
  if (config.banner) embed.setImage(config.banner);

  return embed;
}

function botoesVerificacao(guildId) {
  const config = configGuild(guildId);

  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("verificar")
      .setLabel(config.botao)
      .setStyle(ButtonStyle.Success)
  );
}

function painelConfig(guildId) {
  const config = configGuild(guildId);

  const embed = new EmbedBuilder()
    .setTitle("⚙️ AUTH SECURITY")
    .setDescription(
      `**Nome:** ${config.nome}\n` +
      `**Botão:** ${config.botao}\n` +
      `**Tamanho:** ${config.tamanho}\n` +
      `**Ocultar:** ${config.ocultarMensagem ? "Sim" : "Não"}\n` +
      `**Cargo:** ${config.cargo || "Não configurado"}\n` +
      `**Logs:** ${config.logs || "Não configurado"}`
    )
    .setColor("#8000FF");

  const botoes = [
    ["cfg_nome", "✏️ Nome"],
    ["cfg_foto", "🖼️ Foto do Bot"],
    ["cfg_thumb", "🌆 Thumbnail"],
    ["cfg_banner", "🎨 Banner"],
    ["cfg_msg", "📝 Mensagem"],
    ["cfg_botao", "🔘 Texto do Botão"],
    ["cfg_tamanho", "📐 Tamanho"],
    ["cfg_ocultar", "🙈 Ocultar"],
    ["cfg_cargo", "🛡️ Cargo"],
    ["cfg_logs", "📋 Logs"],
    ["cfg_reset", "♻️ Restaurar"]
  ];

  const linhas = [];

  for (let i = 0; i < botoes.length; i += 3) {
    const linha = new ActionRowBuilder();

    for (const [id, label] of botoes.slice(i, i + 3)) {
      linha.addComponents(
        new ButtonBuilder()
          .setCustomId(id)
          .setLabel(label)
          .setStyle(id === "cfg_reset" ? ButtonStyle.Danger : ButtonStyle.Secondary)
      );
    }

    linhas.push(linha);
  }

  return { embeds: [embed], components: linhas };
}

const comandos = [
  new SlashCommandBuilder()
    .setName("consultar")
    .setDescription("Consultar membro")
    .addUserOption(o => o.setName("membro").setDescription("Membro").setRequired(true)),

  new SlashCommandBuilder()
    .setName("buscar")
    .setDescription("Buscar membro por ID")
    .addStringOption(o => o.setName("id").setDescription("ID do Discord").setRequired(true)),

  new SlashCommandBuilder()
    .setName("revogar")
    .setDescription("Revogar verificação")
    .addUserOption(o => o.setName("membro").setDescription("Membro").setRequired(true)),

  new SlashCommandBuilder().setName("estatisticas").setDescription("Estatísticas"),
  new SlashCommandBuilder().setName("exportar").setDescription("Exportar registros"),
  new SlashCommandBuilder()
    .setName("historico")
    .setDescription("Consultar histórico")
    .addUserOption(o => o.setName("membro").setDescription("Membro").setRequired(false)),
  new SlashCommandBuilder().setName("verificados").setDescription("Listar verificados"),
  new SlashCommandBuilder().setName("painel").setDescription("Publicar painel"),
  new SlashCommandBuilder().setName("painelconfig").setDescription("Configurar bot")
];

async function registrarComandos() {
  if (!CLIENT_ID || !GUILD_ID) return;

  const rest = new REST({ version: "10" }).setToken(TOKEN);

  await rest.put(
    Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
    { body: comandos.map(c => c.toJSON()) }
  );

  console.log("Comandos registrados!");
}

function registrarVerificacao(guildId, usuario, acao, admin = null) {
  const dados = servidor(guildId);

  dados.registros.push({
    usuario: usuario.id,
    nome: usuario.tag,
    acao,
    administrador: admin,
    data: new Date().toISOString()
  });

  salvarDados();
}

async function enviarLog(guild, titulo, descricao) {
  const config = configGuild(guild.id);
  const canal = guild.channels.cache.get(config.logs);

  if (!canal || !canal.isTextBased()) return;

  await canal.send({
    embeds: [
      new EmbedBuilder()
        .setTitle(titulo)
        .setDescription(descricao)
        .setColor("#8000FF")
        .setTimestamp()
    ]
  }).catch(console.error);
}

client.once("ready", async () => {
  console.log(`AUTH SECURITY conectado: ${client.user.tag}`);

  try {
    await registrarComandos();
  } catch (erro) {
    console.error("Erro ao registrar comandos:", erro);
  }
});

client.on("messageCreate", async message => {
  if (message.author.bot || !message.guild) return;

  const comando = message.content.toLowerCase().trim();

  if (!["!painel", "!painelconfig", "!verificados"].includes(comando)) return;

  if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
    return message.reply("❌ Apenas administradores.");
  }

  if (comando === "!painel") {
    await message.channel.send({
      embeds: [embedVerificacao(message.guild.id)],
      components: [botoesVerificacao(message.guild.id)]
    });

    if (configGuild(message.guild.id).ocultarMensagem) {
      await message.delete().catch(() => {});
    }
  }

  if (comando === "!painelconfig") {
    await message.channel.send(painelConfig(message.guild.id));
  }

  if (comando === "!verificados") {
    const lista = servidor(message.guild.id).registros
      .filter(r => r.acao === "verificado")
      .slice(-15)
      .reverse();

    const embed = new EmbedBuilder()
      .setTitle("📋 Membros verificados")
      .setColor("#8000FF")
      .setDescription(
        lista.length
          ? lista.map(r => `👤 ${r.nome}\n🆔 ${r.usuario}`).join("\n\n")
          : "Nenhum registro."
      );

    await message.channel.send({ embeds: [embed] });
  }
});

client.on("interactionCreate", async interaction => {
  if (!interaction.guild) return;

  const guildId = interaction.guild.id;
  const config = configGuild(guildId);

  if (interaction.isButton() && interaction.customId === "verificar") {
    const cargo = interaction.guild.roles.cache.get(config.cargo);

    if (!cargo || cargo.managed ||
        cargo.position >= interaction.guild.members.me.roles.highest.position) {
      return interaction.reply({
        content: "❌ Cargo inválido ou não configurado.",
        ephemeral: true
      });
    }

    try {
      const membro = await interaction.guild.members.fetch(interaction.user.id);

      if (membro.roles.cache.has(cargo.id)) {
        return interaction.reply({
          content: "✅ Você já está verificado!",
          ephemeral: true
        });
      }

      await membro.roles.add(cargo);

      registrarVerificacao(guildId, interaction.user, "verificado");

      await interaction.reply({
        content: "✅ Verificação concluída!",
        ephemeral: true
      });

      await enviarLog(
        interaction.guild,
        "Nova verificação",
        `Usuário: ${interaction.user.tag}\nID: ${interaction.user.id}`
      );
    } catch (erro) {
      console.error(erro);

      if (!interaction.replied) {
        await interaction.reply({
          content: "❌ Erro ao verificar. Confira as permissões.",
          ephemeral: true
        });
      }
    }

    return;
  }

  if (interaction.isButton() && interaction.customId.startsWith("cfg_")) {
    if (!administrador(interaction)) {
      return interaction.reply({ content: "❌ Sem permissão.", ephemeral: true });
    }

    const id = interaction.customId;

    if (id === "cfg_ocultar") {
      config.ocultarMensagem = !config.ocultarMensagem;
      salvarDados();
      return interaction.update(painelConfig(guildId));
    }

    if (id === "cfg_reset") {
      servidor(guildId).config = { ...padrao };
      salvarDados();
      return interaction.update(painelConfig(guildId));
    }

    const campos = {
      cfg_nome: ["Nome do painel", "Digite o nome", "nome"],
      cfg_foto: ["Foto do bot", "Link da imagem", "foto"],
      cfg_thumb: ["Thumbnail", "Link da imagem", "thumb"],
      cfg_banner: ["Banner", "Link da imagem", "banner"],
      cfg_msg: ["Mensagem", "Digite a mensagem", "msg"],
      cfg_botao: ["Texto do botão", "Digite o texto", "botao"],
      cfg_tamanho: ["Tamanho", "compacto, medio ou grande", "tamanho"],
      cfg_cargo: ["Cargo", "ID do cargo", "cargo"],
      cfg_logs: ["Canal de logs", "ID do canal", "logs"]
    };

    const dados = campos[id];
    if (!dados) return;

    const [titulo, pergunta, campo] = dados;

    const modal = new ModalBuilder()
      .setCustomId(`modal_${campo}`)
      .setTitle(titulo);

    modal.addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId("valor")
          .setLabel(pergunta)
          .setStyle(campo === "msg" ? TextInputStyle.Paragraph : TextInputStyle.Short)
          .setRequired(true)
          .setMaxLength(campo === "msg" ? 1000 : 100)
      )
    );

    return interaction.showModal(modal);
  }

  if (interaction.isModalSubmit() && interaction.customId.startsWith("modal_")) {
    if (!administrador(interaction)) {
      return interaction.reply({ content: "❌ Sem permissão.", ephemeral: true });
    }

    const campo = interaction.customId.replace("modal_", "");
    const valor = interaction.fields.getTextInputValue("valor").trim();

    if (!valor) {
      return interaction.reply({ content: "❌ Valor inválido.", ephemeral: true });
    }

    if (campo === "tamanho") {
      const tamanho = valor.toLowerCase();

      if (!["compacto", "medio", "grande"].includes(tamanho)) {
        return interaction.reply({
          content: "❌ Use compacto, medio ou grande.",
          ephemeral: true
        });
      }

      config.tamanho = tamanho;
    } else if (campo === "nome") config.nome = valor;
    else if (campo === "msg") config.mensagem = valor;
    else if (campo === "botao") config.botao = valor;
    else if (campo === "thumb" || campo === "banner") {
      try {
        const url = new URL(valor);
        if (!["http:", "https:"].includes(url.protocol)) throw new Error();

        if (campo === "thumb") config.thumbnail = valor;
        else config.banner = valor;
      } catch {
        return interaction.reply({ content: "❌ Link inválido.", ephemeral: true });
      }
    } else if (campo === "cargo") {
      const cargo = interaction.guild.roles.cache.get(valor);

      if (!cargo || cargo.managed ||
          cargo.position >= interaction.guild.members.me.roles.highest.position) {
        return interaction.reply({ content: "❌ Cargo inválido.", ephemeral: true });
      }

      config.cargo = valor;
    } else if (campo === "logs") {
      const canal = interaction.guild.channels.cache.get(valor);

      if (!canal || !canal.isTextBased()) {
        return interaction.reply({ content: "❌ Canal inválido.", ephemeral: true });
      }

      config.logs = valor;
    } else if (campo === "foto") {
      try {
        const url = new URL(valor);
        if (!["http:", "https:"].includes(url.protocol)) throw new Error();

        const resposta = await fetch(url);
        if (!resposta.ok ||
            !resposta.headers.get("content-type")?.startsWith("image/")) {
          throw new Error();
        }

        const buffer = Buffer.from(await resposta.arrayBuffer());

        if (buffer.length > 8 * 1024 * 1024) throw new Error();

        await client.user.setAvatar(buffer);
      } catch {
        return interaction.reply({
          content: "❌ Não consegui alterar a foto do bot.",
          ephemeral: true
        });
      }
    }

    salvarDados();

    return interaction.reply({
      content: "✅ Configuração salva!",
      ephemeral: true
    });
  }

  if (!interaction.isChatInputCommand()) return;

  if (!administrador(interaction)) {
    return interaction.reply({ content: "❌ Apenas administradores.", ephemeral: true });
  }

  const registros = servidor(guildId).registros;
  const nome = interaction.commandName;

  if (nome === "painel") {
    return interaction.reply({
      embeds: [embedVerificacao(guildId)],
      components: [botoesVerificacao(guildId)]
    });
  }

  if (nome === "painelconfig") {
    return interaction.reply({ ...painelConfig(guildId), ephemeral: true });
  }

  if (nome === "consultar" || nome === "buscar") {
    const usuario = nome === "consultar"
      ? interaction.options.getUser("membro")
      : await client.users.fetch(interaction.options.getString("id")).catch(() => null);

    if (!usuario) {
      return interaction.reply({ content: "❌ Usuário não encontrado.", ephemeral: true });
    }

    const dados = registros.filter(r => r.usuario === usuario.id);

    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setTitle("🔎 Consulta")
          .setColor("#8000FF")
          .setDescription(
            `**Usuário:** ${usuario.tag}\n` +
            `**ID:** ${usuario.id}\n` +
            `**Verificações:** ${dados.filter(r => r.acao === "verificado").length}\n` +
            `**Última ação:** ${dados.at(-1)?.acao || "Nenhuma"}`
          )
      ],
      ephemeral: true
    });
  }

  if (nome === "revogar") {
    await interaction.deferReply({ ephemeral: true });

    const usuario = interaction.options.getUser("membro");
    const membro = await interaction.guild.members.fetch(usuario.id).catch(() => null);
    const cargo = interaction.guild.roles.cache.get(config.cargo);

    if (!membro || !cargo || !membro.roles.cache.has(cargo.id)) {
      return interaction.editReply("❌ Membro ou cargo não encontrado.");
    }

    if (cargo.position >= interaction.guild.members.me.roles.highest.position) {
      return interaction.editReply("❌ Cargo acima da hierarquia do bot.");
    }

    try {
      await membro.roles.remove(cargo);

      registrarVerificacao(guildId, usuario, "revogado", interaction.user.id);

      await enviarLog(
        interaction.guild,
        "Verificação revogada",
        `Usuário: ${usuario.tag}\nAdministrador: ${interaction.user.tag}`
      );

      return interaction.editReply("✅ Verificação revogada.");
    } catch (erro) {
      console.error(erro);
      return interaction.editReply("❌ Erro ao revogar.");
    }
  }

  if (nome === "estatisticas") {
    const verificacoes = registros.filter(r => r.acao === "verificado").length;
    const revogacoes = registros.filter(r => r.acao === "revogado").length;

    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setTitle("📊 Estatísticas")
          .setColor("#8000FF")
          .addFields(
            { name: "Verificações", value: `${verificacoes}`, inline: true },
            { name: "Revogações", value: `${revogacoes}`, inline: true },
            { name: "Total", value: `${registros.length}`, inline: true }
          )
      ],
      ephemeral: true
    });
  }

  if (nome === "historico") {
    const usuario = interaction.options.getUser("membro");

    const lista = (usuario
      ? registros.filter(r => r.usuario === usuario.id)
      : registros
    ).slice(-15).reverse();

    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setTitle("📚 Histórico")
          .setColor("#8000FF")
          .setDescription(
            lista.length
              ? lista.map(r =>
                  `**${r.acao.toUpperCase()}**\n👤 ${r.nome}\n🆔 ${r.usuario}\n📅 ${new Date(r.data).toLocaleString("pt-BR")}`
                ).join("\n\n")
              : "Nenhum registro encontrado."
          )
      ],
      ephemeral: true
    });
  }

  if (nome === "verificados") {
    const lista = registros.filter(r => r.acao === "verificado").slice(-15).reverse();

    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setTitle("📋 Verificados")
          .setColor("#8000FF")
          .setDescription(
            lista.length
              ? lista.map(r => `👤 ${r.nome}\n🆔 ${r.usuario}`).join("\n\n")
              : "Nenhum registro."
          )
      ],
      ephemeral: true
    });
  }

  if (nome === "exportar") {
    const arquivo = new AttachmentBuilder(
      Buffer.from(JSON.stringify(registros, null, 2)),
      { name: "auth-security-registros.json" }
    );

    return interaction.reply({
      content: "📁 Exportação concluída.",
      files: [arquivo],
      ephemeral: true
    });
  }
});

process.on("unhandledRejection", erro => console.error(erro));

if (!TOKEN) {
  console.error("Configure DISCORD_TOKEN na FadeHost.");
} else {
  client.login(TOKEN);
    }
                   
