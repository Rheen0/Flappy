class FlappyScene extends Phaser.Scene {
    constructor() {
        super({ key: 'FlappyScene' });
    }

    preload() {
        this.load.image('background', 'assets/Background.png');
        this.load.image('ground', 'assets/Style/TileStyle1.png');
        this.load.image('pipe', 'assets/Style/PipeStyle1.png');
        this.load.image('bird1', 'assets/Bird/Frame-1.png');
        this.load.image('bird2', 'assets/Bird/frame-2.png');
        this.load.image('bird3', 'assets/Bird/frame-3.png');
        this.load.image('bird4', 'assets/Bird/frame-4.png');

        this.load.audio('flapSound', 'assets/sfx/flap.mp3');
        this.load.audio('scoreSound', 'assets/sfx/score.mp3');
        this.load.audio('hitSound', 'assets/sfx/hit.mp3');
    }

    create() {
        // ---------------------
        // Background
        // ---------------------
        this.bg1 = this.add.image(0, 0, 'background').setOrigin(0, 0);
        this.bg2 = this.add.image(0, 0, 'background').setOrigin(0, 0);

        const bgScale = this.scale.height / this.bg1.height;
        this.bg1.setScale(bgScale);
        this.bg2.setScale(bgScale);

        // After scaling, position the second bg correctly
        this.bgWidth = this.bg1.displayWidth;
        this.bg1.x = 0;
        this.bg2.x = this.bgWidth;

        // ---------------------
        // Ground
        // ---------------------
        const groundHeight = 40;
        this.ground1 = this.add.image(0, this.scale.height - groundHeight, 'ground').setOrigin(0, 0);
        this.ground2 = this.add.image(0, this.scale.height - groundHeight, 'ground').setOrigin(0, 0);

        const groundScaleY = groundHeight / this.ground1.height;
        const groundScaleX = this.bgWidth / this.ground1.width;
        this.ground1.setScale(groundScaleX, groundScaleY);
        this.ground2.setScale(groundScaleX, groundScaleY);

        // Position ground2 after scaling
        this.ground2.x = this.ground1.displayWidth;

        this.physics.add.existing(this.ground1, true);
        this.physics.add.existing(this.ground2, true);

        // ---------------------
        // Bird
        // ---------------------
        this.anims.create({
            key: 'fly',
            frames: [
                { key: 'bird1' },
                { key: 'bird2' },
                { key: 'bird3' },
                { key: 'bird4' }
            ],
            frameRate: 10,
            repeat: -1
        });

        this.bird = this.physics.add.sprite(100, this.scale.height / 2, 'bird1');

        const birdTargetHeight = this.scale.height * 0.05;
        const birdScale = birdTargetHeight / this.bird.height;
        this.bird.setScale(birdScale);

        this.bird.play('fly');
        this.bird.setCollideWorldBounds(true);
        this.bird.body.setGravityY(800);
        this.bird.body.setSize(this.bird.width * 0.6, this.bird.height * 0.6);

        this.input.on('pointerdown', () => this.flap());

        // Groups
        this.pipes = this.physics.add.group();
        this.scoreZones = this.physics.add.group();

        this.scheduleNextPipe();

        // Collisions
        this.physics.add.collider(this.bird, this.ground1, this.gameOver, null, this);
        this.physics.add.collider(this.bird, this.ground2, this.gameOver, null, this);
        this.physics.add.overlap(this.bird, this.pipes, this.gameOver, null, this);
        this.physics.add.overlap(this.bird, this.scoreZones, this.hitScoreZone, null, this);

        const fontSize = Math.round(this.scale.height * 0.05);
        this.score = 0;
        this.scoreText = this.add.text(20, 20, 'Score: 0', { fontSize: `${fontSize}px`, fill: '#fff' });

        this.sfx = {
            flap: this.sound.add('flapSound'),
            score: this.sound.add('scoreSound'),
            hit: this.sound.add('hitSound')
        };

        this.isGameOver = false;
    }

    flap() {
        if (this.isGameOver) return;
        this.bird.setVelocityY(-300);
        this.sfx.flap.play();
        this.tweens.add({
            targets: this.bird,
            angle: -20,
            duration: 100,
            onComplete: () => this.tweens.add({ targets: this.bird, angle: 90, duration: 600, ease: 'Linear' })
        });
    }

    spawnPipes() {
        const gap = this.scale.height * 0.25; // 25% of screen height
        const minY = 100;
        const maxY = this.scale.height - 100 - gap;
        const gapY = Phaser.Math.Between(minY, maxY);

        const pipeWidth = 60;
        const pipeHeight = this.scale.height;

        const pipeTop = this.physics.add.image(this.scale.width, gapY, 'pipe')
            .setOrigin(0, 1).setFlipY(true).setDisplaySize(pipeWidth, pipeHeight);
        pipeTop.body.immovable = true;
        pipeTop.body.allowGravity = false;
        this.pipes.add(pipeTop);

        const pipeBottom = this.physics.add.image(this.scale.width, gapY + gap, 'pipe')
            .setOrigin(0, 0).setDisplaySize(pipeWidth, pipeHeight);
        pipeBottom.body.immovable = true;
        pipeBottom.body.allowGravity = false;
        this.pipes.add(pipeBottom);

        const zone = this.add.zone(this.scale.width + pipeWidth, gapY + gap / 2, 10, gap);
        this.physics.add.existing(zone);
        zone.body.allowGravity = false;
        zone.body.immovable = true;
        this.scoreZones.add(zone);

        this.tweens.add({
            targets: [pipeTop, pipeBottom, zone],
            x: -100,
            duration: 8000,
            ease: 'Linear',
            onComplete: () => { pipeTop.destroy(); pipeBottom.destroy(); zone.destroy(); }
        });
    }

    scheduleNextPipe() {
        const delay = Phaser.Math.Between(2800, 5000);
        this.time.addEvent({
            delay: delay,
            callback: () => { if (!this.isGameOver) { this.spawnPipes(); this.scheduleNextPipe(); } },
            callbackScope: this
        });
    }

    hitScoreZone(bird, zone) {
        if (!zone.scored) {
            zone.scored = true;
            this.score++;
            this.scoreText.setText('Score: ' + this.score);
            this.sfx.score.play();
        }
    }

    gameOver() {
        if (this.isGameOver) return;
        this.isGameOver = true;
        this.physics.pause();
        this.bird.setTint(0xff0000);
        this.bird.anims.stop();
        this.sfx.hit.play();
        this.add.text(this.scale.width / 2, this.scale.height / 2, 'GAME OVER', { fontSize: '48px', fill: '#fff' }).setOrigin(0.5);
        this.time.delayedCall(2000, () => this.scene.restart());
    }

    update() {
        if (!this.isGameOver) {
            const scrollSpeed = 2;

            // Background
            this.bg1.x -= scrollSpeed;
            this.bg2.x -= scrollSpeed;
            if (this.bg1.x + this.bgWidth <= 0) this.bg1.x = this.bg2.x + this.bgWidth;
            if (this.bg2.x + this.bgWidth <= 0) this.bg2.x = this.bg1.x + this.bgWidth;

            // Ground
            this.ground1.x -= scrollSpeed;
            this.ground2.x -= scrollSpeed;
            if (this.ground1.x + this.ground1.displayWidth <= 0) this.ground1.x = this.ground2.x + this.ground2.displayWidth;
            if (this.ground2.x + this.ground2.displayWidth <= 0) this.ground2.x = this.ground1.x + this.ground1.displayWidth;
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 480,
    height: window.innerHeight,
    physics: { default: 'arcade', arcade: { debug: false } },
    scene: FlappyScene
};

const game = new Phaser.Game(config);
