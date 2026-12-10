const {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  SlashCommandBuilder,
  REST,
  Routes,
  PermissionFlagsBits,
  ChannelType
} = require('discord.js');
const fs = require('fs');
const path = require('path');

const config = require('./config.json');

// Arquivo de dados
const dataPath = path.join(__dirname, 'data', 'verificados.json');
const configPath = path.join(__dirname, 'data', 'config.json');

// Garante que as pastas/arquivos existem
if (!fs.existsSync(path.join(__dirname, 'data'))) {
  fs.mkdirSync(path.join(__dirname, 'data'));
}
if (!fs.existsSync(dataPath)) fs.writeFileSync(dataPath, '[]');
if (!fs.existsSync(configPath)) {
  fs.writeFileSync(configPath, JSON.stringify({
    canalVerificacao: null,
    cargoVerificado: null,
    logChannel: null
  }, null, 2));
}

function carregarVerificados() {
  return JSON.parse(fs.readFileSync(dataPath, 'utf8'));
}

function salvarVerificados(data) {
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
}

function carregarConfig() {
  return JSON.parse(fs.readFileSync(configPath, 'utf8'));
}

function salvarConfig(data) {
  fs.writeFileSync(configPath, JSON.stringify(data, null, 2));
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel]
});

// ===================== REGISTRAR COMANDOS =====================
const commands = [
  new SlashCommandBuilder()
    .setName('painel')
    .setDescription('Envia o painel de verificação')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  new SlashCommandBuilder()
    .setName('painelconfig')
    .setDescription('Configura o sistema de verificação')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption(opt =>
      opt.setName('canal')
        .setDescription('Canal onde o painel vai ficar')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true))
    .addRoleOption(opt =>
      opt.setName('cargo')
        .setDescription('Cargo que a pessoa recebe ao verificar')
        .setRequired(true))
    .addChannelOption(opt =>
      opt.setName('log')
        .setDescription('Canal de logs das verificações')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(false)),

  new SlashCommandBuilder()
    .setName('historico')
    .setDescription('Mostra o histórico de verificações')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption(opt =>
      opt.setName('usuario')
        .setDescription('Ver histórico de um usuário específico')
        .setRequired(false))
    .addIntegerOption(opt =>
      opt.setName('quantidade')
        .setDescription('Quantos registros mostrar (padrão 10)')
        .setRequired(false))
];

const rest = new REST({ version: '10' }).setToken(config.token);

(async () => {
  try {
    console.log('Registrando comandos...');
    await rest.put(
      Routes.applicationGuildCommands(config.clientId, config.guildId),
      { body: commands }
    );
    console.log('Comandos registrados com sucesso!');
  } catch (err) {
    console.error(err);
  }
})();

// ===================== BOT PRONTO =====================
client.once('ready', () => {
  console.log(`Bot online como ${client.user.tag}`);
});

// ===================== INTERAÇÕES =====================
client.on('interactionCreate', async interaction => {

  // ========== COMANDO /painel ==========
  if (interaction.isChatInputCommand() && interaction.commandName === 'painel') {
    const embed = new EmbedBuilder()
      .setTitle('🔐 Sistema de Verificação')
      .setDescription('Clique no botão abaixo para se verificar.\nVocê precisará informar seu **email**.')
      .setColor('#2b2d31')
      .setFooter({ text: 'Após verificar você receberá o cargo de verificado' });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('verificar')
        .setLabel('Verificar agora')
        .setStyle(ButtonStyle.Success)
        .setEmoji('✅')
    );

    await interaction.reply({ content: 'Painel enviado!', ephemeral: true });
    await interaction.channel.send({ embeds: [embed], components: [row] });
  }

  // ========== COMANDO /painelconfig ==========
  if (interaction.isChatInputCommand() && interaction.commandName === 'painelconfig') {
    const canal = interaction.options.getChannel('canal');
    const cargo = interaction.options.getRole('cargo');
    const log = interaction.options.getChannel('log');

    const cfg = carregarConfig();
    cfg.canalVerificacao = canal.id;
    cfg.cargoVerificado = cargo.id;
    if (log) cfg.logChannel = log.id;
    salvarConfig(cfg);

    const embed = new EmbedBuilder()
      .setTitle('✅ Configuração salva')
      .addFields(
        { name: 'Canal do painel', value: `<#${canal.id}>`, inline: true },
        { name: 'Cargo de verificado', value: `<@&${cargo.id}>`, inline: true },
        { name: 'Canal de logs', value: log ? `<#${log.id}>` : 'Não definido', inline: true }
      )
      .setColor('Green');

    await interaction.reply({ embeds: [embed], ephemeral: true });
  }

  // ========== COMANDO /historico ==========
  if (interaction.isChatInputCommand() && interaction.commandName === 'historico') {
    const usuario = interaction.options.getUser('usuario');
    const quantidade = interaction.options.getInteger('quantidade') || 10;

    let lista = carregarVerificados();

    if (usuario) {
      lista = lista.filter(v => v.id === usuario.id);
    }

    lista = lista.slice(-quantidade).reverse();

    if (lista.length === 0) {
      return interaction.reply({ content: 'Nenhum registro encontrado.', ephemeral: true });
    }

    const embed = new EmbedBuilder()
      .setTitle('📜 Histórico de Verificações')
      .setColor('#5865F2')
      .setDescription(
        lista.map((v, i) => 
          `**\( {i + 1}.** <@ \){v.id}> (\`${v.username}\`)\n` +
          `📧 Email: \`${v.email}\`\n` +
          `🌐 IP: \`${v.ip}\`\n` +
          `📅 ${v.data}`
        ).join('\n\n')
      )
      .setFooter({ text: `Total de registros: ${carregarVerificados().length}` });

    await interaction.reply({ embeds: [embed], ephemeral: true });
  }

  // ========== BOTÃO VERIFICAR ==========
  if (interaction.isButton() && interaction.customId === 'verificar') {
    const modal = new ModalBuilder()
      .setCustomId('modal_verificacao')
      .setTitle('Verificação');

    const emailInput = new TextInputBuilder()
      .setCustomId('email')
      .setLabel('Digite seu email')
      .setStyle(TextInputStyle.Short)
      .setPlaceholder('exemplo@email.com')
      .setRequired(true);

    modal.addComponents(new ActionRowBuilder().addComponents(emailInput));
    await interaction.showModal(modal);
  }

  // ========== MODAL DE VERIFICAÇÃO ==========
  if (interaction.isModalSubmit() && interaction.customId === 'modal_verificacao') {
    const email = interaction.fields.getTextInputValue('email');
    const cfg = carregarConfig();

    // Verifica se o email parece válido
    if (!email.includes('@') || !email.includes('.')) {
      return interaction.reply({ content: '❌ Email inválido. Tente novamente.', ephemeral: true });
    }

    const verificados = carregarVerificados();

    // Evita verificar duas vezes
    if (verificados.find(v => v.id === interaction.user.id)) {
      return interaction.reply({ content: 'Você já está verificado!', ephemeral: true });
    }

    const registro = {
      id: interaction.user.id,
      username: interaction.user.username,
      tag: interaction.user.tag,
      email: email,
      ip: 'Não disponível (precisa de site)', // Discord não fornece IP
      data: new Date().toLocaleString('pt-BR')
    };

    verificados.push(registro);
    salvarVerificados(verificados);

    // Dá o cargo
    if (cfg.cargoVerificado) {
      try {
        const member = await interaction.guild.members.fetch(interaction.user.id);
        await member.roles.add(cfg.cargoVerificado);
      } catch (err) {
        console.log('Erro ao dar cargo:', err.message);
      }
    }

    // Envia log
    if (cfg.logChannel) {
      const logChannel = interaction.guild.channels.cache.get(cfg.logChannel);
      if (logChannel) {
        const logEmbed = new EmbedBuilder()
          .setTitle('✅ Nova Verificação')
          .addFields(
            { name: 'Usuário', value: `\( {interaction.user} (\` \){interaction.user.id}\`)`, inline: false },
            { name: 'Nome', value: interaction.user.username, inline: true },
            { name: 'Email', value: email, inline: true },
            { name: 'IP', value: 'Não disponível', inline: true },
            { name: 'Data', value: registro.data, inline: false }
          )
          .setColor('Green')
          .setTimestamp();

        logChannel.send({ embeds: [logEmbed] });
      }
    }

    await interaction.reply({
      content: '✅ Você foi verificado com sucesso! Seu cargo foi adicionado.',
      ephemeral: true
    });
  }
});

client.login(config.token); 
