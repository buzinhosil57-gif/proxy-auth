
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
  banner: "",
  tamanho: "medio",
  ocultarMensagem: false
};

let config = { ...padrao };

client.once("ready", () => {
  console.log(`Bot conectado: ${client.user.tag}`);
});

// TAMANHO DOS PAINÉIS
function aplicarTamanhoPainel(embed) {
  if (config.tamanho === "medio") {
    embed.addFields({
      name: "📌 Como funciona?",
      value: "Clique no botão abaixo para concluir sua verificação."
    });
  }

  if (config.tamanho === "grande") {
    embed.addFields(
      {
        name: "📌 Etapa 1",
        value: "Leia as instruções do servidor."
      },
      {
        name: "🔐 Etapa 2",
        value: "Clique no botão de verificação."
      },
      {
        name: "✅ Etapa 3",
        value: "Seu acesso será liberado após a confirmação."
      }
    );
  }

  return embed;
}

// PAINEL DE VERIFICAÇÃO
function embedVerificacao() {
  const embed = new EmbedBuilder()
    .setTitle(`${config.emoji} ${config.nome}`)
    .setDescription(config.mensagem)
    .setColor("#8000FF");

  aplicarTamanhoPainel(embed);

  if (config.thumbnail) embed.setThumbnail(config.thumbnail);
  if (config.banner) embed.setImage(config.banner);

  return embed;
}

// BOTÃO DE VERIFICAÇÃO
function botoesVerificacao() {
  const botao = new ButtonBuilder()
    .setCustomId("verificar")
    .setLabel(config.botao)
    .setStyle(ButtonStyle.Success);

  return new ActionRowBuilder().addComponents(botao);
}

// PAINEL DE CONFIGURAÇÃO
function painelConfig() {
  const embed = new EmbedBuilder()
    .setTitle("⚙️ Painel de Configuração")
    .setDescription(
      "**Personalize seu bot usando os botões abaixo!**\n\n" +
      `**Nome do painel:** ${config.nome}\n` +
      `**Botão:** ${config.botao}\n` +
      `**Tamanho:** ${config.tamanho}\n` +
      `**Ocultar mensagem:** ${config.ocultarMensagem ? "Ativado" : "Desativado"}\n` +
      `**Cargo:** ${CARGO_VERIFICADO}\n` +
      `**Canal de logs:** ${CANAL_LOGS}\n` +
      `**Thumbnail:** ${config.thumbnail ? "Configurada" : "Não configurada"}\n` +
      `**Banner:** ${config.banner ? "Configurado" : "Não configurado"}`
    )
    .setColor("#8000FF")
    .setFooter({
      text: "Painel de Administração • Versão 1.2"
    });

  if (config.thumbnail) embed.setThumbnail(config.thumbnail);
  if (config.banner) embed.setImage(config.banner);

  const botoes = [
    ["cfg_nome", "✏️ Nome do Painel"],
    ["cfg_foto", "🖼️ Foto do Bot"],
    ["cfg_thumb", "🌆 Thumbnail"],
    ["cfg_banner", "🎨 Banner"],
    ["cfg_msg", "📝 Mensagem"],
    ["cfg_botao", "🔘 Texto do Botão"],
    ["cfg_tamanho", "📐 Tamanho dos Painéis"],
    ["cfg_ocultar", "🙈 Ocultar Mensagem"],
    ["cfg_cargo", "🛡️ Cargo Verificado"],
    ["cfg_logs", "📋 Canal de Registros"],
    ["cfg_reset", "♻️ Restaurar Padrões"]
  ];

  const tamanhos = [3, 2, 2, 2, 2];
  const linhas = [];
  let inicio = 0;

  for (const quantidade of tamanhos) {
    const linha = new ActionRowBuilder();

    for (const [id, label] of botoes.slice(
      inicio,
      inicio + quantidade
    )) {
      linha.addComponents(
        new ButtonBuilder()
          .setCustomId(id)
          .setLabel(label)
          .setStyle(
            id === "cfg_reset"
              ? ButtonStyle.Danger
              : id === "cfg_ocultar"
              ? ButtonStyle.Primary
              : ButtonStyle.Secondary
          )
      );
    }

    linhas.push(linha);
    inicio += quantidade;
  }

  return {
    embeds: [embed],
    components: linhas
  };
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
    await message.channel.send({
      embeds: [embedVerificacao()],
      components: [botoesVerificacao()]
    });

    if (config.ocultarMensagem) {
      if (
        message.guild.members.me.permissionsIn(message.channel).has(
          PermissionsBitField.Flags.ManageMessages
        )
      ) {
        await message.delete().catch(() => {});
      }
    }

    return;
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

    const mensagens = await canal.messages.fetch({
      limit: 100
    });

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

    return message.channel.send({
      embeds: [embed]
    });
  }
});

// INTERAÇÕES
client.on("interactionCreate", async (interaction) => {

  // BOTÃO DE VERIFICAÇÃO
  if (
    interaction.isButton() &&
    interaction.customId === "verificar"
  ) {
    const cargo = interaction.guild.roles.cache.get(
      CARGO_VERIFICADO
    );

    if (!cargo) {
      return interaction.reply({
        content: "❌ Cargo de verificação não encontrado.",
        ephemeral: true
      });
    }

    const membro = await interaction.guild.members.fetch(
      interaction.user.id
    );

    if (membro.roles.cache.has(CARGO_VERIFICADO)) {
      return interaction.reply({
        content: "✅ Você já está verificado!",
        ephemeral: true
      });
    }

    try {
      await membro.roles.add(cargo);
    } catch (erro) {
      console.error("Erro ao adicionar cargo:", erro);

      return interaction.reply({
        content: "❌ Não consegui adicionar seu cargo. Verifique as permissões do bot.",
        ephemeral: true
      });
    }

    await interaction.reply({
      content: "✅ Você foi verificado com sucesso!",
      ephemeral: true
    });

    const canal = interaction.guild.channels.cache.get(
      CANAL_LOGS
    );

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
      }).catch(console.error);
    }

    return;
  }

  // ADMINISTRAÇÃO DO PAINEL
  if (
    interaction.isButton() &&
    interaction.customId.startsWith("cfg_")
  ) {
    if (!interaction.memberPermissions?.has(
      PermissionsBitField.Flags.Administrator
    )) {
      return interaction.reply({
        content: "❌ Apenas administradores podem configurar.",
        ephemeral: true
      });
    }

    const id = interaction.customId;

    // OCULTAR OU MOSTRAR MENSAGEM
    if (id === "cfg_ocultar") {
      config.ocultarMensagem = !config.ocultarMensagem;

      return interaction.update(painelConfig());
    }

    // RESTAURAR PADRÕES
    if (id === "cfg_reset") {
      config = { ...padrao };

      return interaction.update(painelConfig());
    }

    const campos = {
      cfg_nome: [
        "Alterar nome do painel",
        "Digite o nome do painel",
        "nome"
      ],

      cfg_foto: [
        "Alterar foto do bot",
        "Cole o link da imagem",
        "foto"
      ],

      cfg_thumb: [
        "Alterar Thumbnail",
        "Cole o link da imagem",
        "thumb"
      ],

      cfg_banner: [
        "Alterar Banner",
        "Cole o link da imagem",
        "banner"
      ],

      cfg_msg: [
        "Alterar mensagem",
        "Digite a mensagem de verificação",
        "msg"
      ],

      cfg_botao: [
        "Alterar texto do botão",
        "Digite o texto do botão",
        "botao"
      ],

      cfg_tamanho: [
        "Tamanho dos Painéis",
        "Digite: compacto, medio ou grande",
        "tamanho"
      ],

      cfg_cargo: [
        "Configurar cargo",
        "Digite o ID do cargo",
        "cargo"
      ],

      cfg_logs: [
        "Configurar canal de registros",
        "Digite o ID do canal",
        "logs"
      ]
    };

    const dados = campos[id];

    if (!dados) return;

    const [titulo, pergunta, campo] = dados;

    const modal = new ModalBuilder()
      .setCustomId(`modal_${campo}`)
      .setTitle(titulo);

    const input = new TextInputBuilder()
      .setCustomId("valor")
      .setLabel(pergunta)
      .setStyle(
        campo === "msg"
          ? TextInputStyle.Paragraph
          : TextInputStyle.Short
      )
      .setRequired(true)
      .setMaxLength(
        campo === "msg"
          ? 1000
          : campo === "tamanho"
          ? 20
          : 100
      );

    modal.addComponents(
      new ActionRowBuilder().addComponents(input)
    );

    return interaction.showModal(modal);
  }

  // RECEBER CONFIGURAÇÕES
  if (
    interaction.isModalSubmit() &&
    interaction.customId.startsWith("modal_")
  ) {
    if (!interaction.memberPermissions?.has(
      PermissionsBitField.Flags.Administrator
    )) {
      return interaction.reply({
        content: "❌ Sem permissão.",
        ephemeral: true
      });
    }

    const campo = interaction.customId.replace(
      "modal_",
      ""
    );

    const valor = interaction.fields
      .getTextInputValue("valor")
      .trim();

    if (!valor) {
      return interaction.reply({
        content: "❌ Digite um valor válido.",
        ephemeral: true
      });
    }

    // TAMANHO DOS PAINÉIS
    if (campo === "tamanho") {
      const tamanho = valor
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

      if (!["compacto", "medio", "grande"].includes(tamanho)) {
        return interaction.reply({
          content:
            "❌ Tamanho inválido!\n\n" +
            "📦 compacto\n" +
            "📐 medio\n" +
            "🖥️ grande",
          ephemeral: true
        });
      }

      config.tamanho = tamanho;

      return interaction.reply({
        content:
          `✅ Tamanho alterado para **${tamanho}**!\n` +
          "Use `!painel` para publicar o novo painel.",
        ephemeral: true
      });
    }

    // VALIDAR LINKS
    if (["foto", "thumb", "banner"].includes(campo)) {
      try {
        const url = new URL(valor);

        if (!["http:", "https:"].includes(url.protocol)) {
          throw new Error();
        }
      } catch {
        return interaction.reply({
          content: "❌ Envie um link HTTP ou HTTPS válido.",
          ephemeral: true
        });
      }
    }

    // ALTERAR CONFIGURAÇÕES
    if (campo === "nome") {
      config.nome = valor;
    }

    else if (campo === "foto") {
      try {
        const resposta = await fetch(valor);

        if (!resposta.ok) {
          throw new Error("Não foi possível baixar a imagem.");
        }

        const tipo = resposta.headers.get("content-type") || "";

        if (!tipo.startsWith("image/")) {
          throw new Error("O link não é uma imagem.");
        }

        const buffer = Buffer.from(
          await resposta.arrayBuffer()
        );

        await client.user.setAvatar(buffer);

      } catch (erro) {
        console.error("Erro ao alterar foto:", erro);

        return interaction.reply({
          content:
            "❌ Não consegui alterar a foto. Verifique o link e tente novamente.",
          ephemeral: true
        });
      }
    }

    else if (campo === "thumb") {
      config.thumbnail = valor;
    }

    else if (campo === "banner") {
      config.banner = valor;
    }

    else if (campo === "msg") {
      config.mensagem = valor;
    }

    else if (campo === "botao") {
      config.botao = valor;
    }

    else if (campo === "cargo") {
      const cargo = interaction.guild.roles.cache.get(valor);

      if (!cargo) {
        return interaction.reply({
          content: "❌ ID de cargo não encontrado.",
          ephemeral: true
        });
      }

      CARGO_VERIFICADO = valor;
    }

    else if (campo === "logs") {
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

// INICIAR BOT
if (!TOKEN) {
  console.error("Configure a variável DISCORD_TOKEN.");
} else {
  client.login(TOKEN);
}

  
