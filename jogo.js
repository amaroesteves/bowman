/**
 * JOGO.JS - VERSÃO COM TELA DE NOME E DUAS CENAS
 *
 * Motor: Arcade Physics
 * Estrutura: BootScene (para nome) e GameScene (jogo principal)
 */

// --- CENA 1: TELA DE INÍCIO PARA INSERIR O NOME ---
class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }

    preload() {
        // Carrega o fundo para usar na tela de início
        this.load.image('background', 'https://labs.phaser.io/assets/skies/sky4.png');
    }

    create() {
        this.add.tileSprite(500, 300, 1000, 600, 'background');

        // Adiciona um título
        this.add.text(500, 150, 'Bowman: Meme Edition', {
            fontSize: '50px', fill: '#ffffff', stroke: '#000000', strokeThickness: 5
        }).setOrigin(0.5);

        this.add.text(500, 250, 'Digite seu nome:', {
            fontSize: '32px', fill: '#ffffff'
        }).setOrigin(0.5);

        // Usa o DOM Element do Phaser para criar um campo de input HTML
        const inputElement = this.add.dom(500, 320).createFromHTML(`
            <input type="text" id="name-input" style="
                width: 280px;
                padding: 12px;
                font-size: 20px;
                border: 2px solid #fff;
                border-radius: 10px;
                background-color: rgba(0,0,0,0.5);
                color: #fff;
            " placeholder="Herói dos Memes" maxlength="15">
        `);

        // Cria um botão para iniciar o jogo
        const playButton = this.add.text(500, 400, 'JOGAR', {
            fontSize: '40px', fill: '#00ff00', stroke: '#000000', strokeThickness: 4,
            backgroundColor: 'rgba(0,0,0,0.7)', padding: { left: 20, right: 20, top: 10, bottom: 10 }
        }).setOrigin(0.5).setInteractive();

        // Lógica do botão
        playButton.on('pointerdown', () => {
            const playerName = inputElement.getChildByID('name-input').value;

            // Inicia a cena principal do jogo, passando o nome do jogador
            this.scene.start('GameScene', { playerName: playerName || 'Anônimo' });
        });

        playButton.on('pointerover', () => playButton.setStyle({ fill: '#ffff00' }));
        playButton.on('pointerout', () => playButton.setStyle({ fill: '#00ff00' }));
    }
}


// --- CENA 2: O JOGO PRINCIPAL ---
class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    // O método init é o primeiro a ser chamado e recebe os dados da cena anterior
    init(data) {
        // Armazena o nome do jogador que veio da BootScene
        this.playerName = data.playerName;
    }

    preload() {
        this.load.audio('som_do_acerto', 'assets/audio/som_acerto.mp3');
        this.load.image('flecha_real', 'assets/flecha_real.png');
        this.load.image('background', 'https://labs.phaser.io/assets/skies/sky4.png');
        this.load.image('chao_textura', 'https://labs.phaser.io/assets/textures/soil.png');
        this.load.image('jogador1_img', 'assets/doge.png');
        this.load.image('jogador2_img', 'assets/hide_pain.png');
    }

    create() {
        this.add.tileSprite(500, 300, 1000, 600, 'background');
        this.chao = this.physics.add.staticGroup();
        this.chao.create(500, 980, 'chao_textura').setScale(2).refreshBody();

        this.jogador1 = this.physics.add.sprite(200, 550, 'jogador1_img');
        this.jogador2 = this.physics.add.sprite(800, 550, 'jogador2_img');

        this.jogador1.setScale(0.06);
        this.jogador2.setScale(0.1);
        this.jogador1.body.setSize(this.jogador1.width * 0.5, this.jogador1.height * 0.8);
        this.jogador2.body.setSize(this.jogador2.width * 0.5, this.jogador2.height * 0.8);

        this.jogador1.setImmovable(true).body.setAllowGravity(false);
        this.jogador2.setImmovable(true).body.setAllowGravity(false);
        this.physics.add.collider([this.jogador1, this.jogador2], this.chao);

        // --- Exibe o nome do jogador acima do personagem ---
        this.playerNameText = this.add.text(this.jogador1.x, this.jogador1.y - 150, this.playerName, {
            fontSize: '24px', fill: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.acertoText = this.add.text(this.cameras.main.centerX, this.cameras.main.centerY, 'ACERTOU!', {
            fontSize: '64px', fill: '#00ff00', stroke: '#000000', strokeThickness: 6
        }).setOrigin(0.5).setVisible(false);

        this.trajetoria = this.add.graphics();
        this.grupoDeFlechas = this.physics.add.group();

        this.physics.add.collider(this.grupoDeFlechas, this.chao, this.flechaBateuNoChao, null, this);
        this.sound.play('som_do_acerto', { volume: 0 });

        this.jogador1.setInteractive();
        this.input.setDraggable(this.jogador1);

        this.input.on('dragstart', () => {
            if (this.grupoDeFlechas.countActive(true) === 0) this.trajetoria.clear();
        });

        this.input.on('drag', (pointer, gameObject) => {
            gameObject.setPosition(200, 550);
            if (this.grupoDeFlechas.countActive(true) === 0) {
                this.desenharTrajetoria(pointer.x, pointer.y);
            }
        });

        this.input.on('dragend', (pointer) => {
            if (this.grupoDeFlechas.countActive(true) === 0) {
                this.trajetoria.clear();
                this.disparar(pointer);
            }
        });
    }

    update() {
        this.grupoDeFlechas.children.iterate(function (flecha) {
            if (flecha && flecha.body && flecha.body.enable) {
                flecha.rotation = flecha.body.velocity.angle();
            }
        });
    }

    desenharTrajetoria(endX, endY) {
        this.trajetoria.clear().fillStyle(0xffffff, 0.7);
        const dx = this.jogador1.x - endX;
        const dy = this.jogador1.y - endY;
        const multiplicadorForca = 8;
        let velX = dx * multiplicadorForca;
        let velY = dy * multiplicadorForca;
        let posX = this.jogador1.x;
        let posY = this.jogador1.y;
        const gravidadeY = this.physics.world.gravity.y;

        for (let i = 0; i < 60; i++) {
            if (i % 4 === 0) this.trajetoria.fillCircle(posX, posY, 3);
            posX += velX * (1 / 60);
            posY += velY * (1 / 60);
            velY += gravidadeY * (1 / 60);
        }
    }

    disparar(pointer) {
        if (this.grupoDeFlechas.countActive(true) > 0) return;

        const flecha = this.grupoDeFlechas.create(this.jogador1.x, this.jogador1.y, 'flecha_real');

        flecha.setBounce(0.2);
        flecha.setCollideWorldBounds(true);
        flecha.body.onWorldBounds = true;

        const escalaDaFlecha = 0.08;
        flecha.setScale(escalaDaFlecha);
        const novaLargura = flecha.width * escalaDaFlecha;
        const novaAltura = flecha.height * escalaDaFlecha;
        flecha.body.setSize(novaLargura, novaAltura);

        const multiplicadorForca = 8;
        const dx = this.jogador1.x - pointer.x;
        const dy = this.jogador1.y - pointer.y;
        const velX = dx * multiplicadorForca;
        const velY = dy * multiplicadorForca;
        flecha.setVelocity(velX, velY);

        flecha.rotation = Phaser.Math.Angle.Between(pointer.x, pointer.y, this.jogador1.x, this.jogador1.y);

        this.physics.add.overlap(flecha, this.jogador2, (flechaQueAcertou, oponente) => {
            flechaQueAcertou.body.enable = false;
            this.sound.play('som_do_acerto');
            this.acertoText.setVisible(true);
            this.time.delayedCall(2000, () => {
                this.scene.restart();
            });
        });

        this.physics.world.on('worldbounds', (body) => {
            if (body.gameObject === flecha) {
                flecha.destroy();
            }
        });
    }

    flechaBateuNoChao(flechaQueColidiu, _parteDoChao) {
        const foiBloqueada = flechaQueColidiu.body.blocked.down ||
            flechaQueColidiu.body.blocked.left ||
            flechaQueColidiu.body.blocked.right;

        const parouDeQuicar = Math.abs(flechaQueColidiu.body.velocity.y) < 10;

        if (foiBloqueada && parouDeQuicar) {
            flechaQueColidiu.body.enable = false;
        }
    }
}

// --- Configuração principal do jogo ---
const config = {
    type: Phaser.AUTO,
    // A resolução base do seu jogo
    width: 1000,
    height: 600,
    // Adiciona a configuração para o Scale Manager
    scale: {
        // O parent aponta para a div no seu HTML
        parent: 'game-container',
        // Ajusta o jogo ao ecrã, mantendo a proporção (evita distorção)
        mode: Phaser.Scale.FIT,
        // Centraliza o jogo na horizontal e vertical
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    dom: {
        createContainer: true
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 300 },
            debug: false
        }
    },
    // Define a ordem das cenas. A primeira é a que inicia.
    scene: [BootScene, GameScene]
};

const game = new Phaser.Game(config);
