/* House Edge: a small, self-contained Phaser Texas Hold'em table. */
const WIDTH = 1200;
const HEIGHT = 760;
const STARTING_BANKROLL = 1000;
const STARTING_SMALL_BLIND = 25;
const STARTING_BIG_BLIND = 50;

const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const RED_SUITS = new Set(['♥', '♦']);

class PokerScene extends Phaser.Scene {
  constructor() { super('PokerScene'); }

  create() {
    this.cameras.main.setBackgroundColor('#101316');
    this.state = {
      bankroll: STARTING_BANKROLL,
      houseBankroll: STARTING_BANKROLL,
      hands: 0,
      smallBlind: STARTING_SMALL_BLIND,
      bigBlind: STARTING_BIG_BLIND,
      playerCards: [],
      houseCards: [],
      board: [],
      pot: 0,
      street: 'waiting',
      playerCommitted: 0,
      houseCommitted: 0,
      message: 'Take a seat. The house is ready.',
      result: '',
      gameOver: false,
      handActive: false,
      playerTurn: false,
      houseTurn: false,
      folded: false,
    };
    this.drawTable();
    this.startButton = this.makeButton(600, 660, 260, 54, 'DEAL NEW HAND', () => this.startHand());
    this.actionButtons = [
      this.makeButton(432, 660, 150, 54, 'FOLD', () => this.fold(), '#3a2027'),
      this.makeButton(600, 660, 150, 54, 'CHECK', () => this.checkOrCall()),
      this.makeButton(768, 660, 150, 54, 'BET 100', () => this.bet()),
    ];
    this.refresh();
  }

  drawTable() {
    const g = this.add.graphics();
    g.fillStyle(0x171b20).fillRect(0, 0, WIDTH, HEIGHT);
    g.fillStyle(0x20262d).fillRoundedRect(24, 22, WIDTH - 48, HEIGHT - 46, 24);
    g.lineStyle(2, 0x39434d).strokeRoundedRect(24, 22, WIDTH - 48, HEIGHT - 46, 24);
    g.fillStyle(0x123d35).fillEllipse(600, 367, 990, 485);
    g.lineStyle(5, 0x1e6655).strokeEllipse(600, 367, 990, 485);
    g.lineStyle(2, 0x72b8a0, .18).strokeEllipse(600, 367, 925, 430);
    g.lineStyle(10, 0x3a251a).strokeEllipse(600, 367, 1040, 535);
    g.lineStyle(2, 0x9b7552, .8).strokeEllipse(600, 367, 1022, 517);
    this.drawChipStack(g, 238, 184);
    this.drawChipStack(g, 962, 184);
    this.drawChipStack(g, 238, 510);
    this.drawChipStack(g, 962, 510);
    this.add.text(56, 47, 'HOUSE EDGE', { fontFamily: 'Georgia', fontSize: '30px', color: '#f4d58d', fontStyle: 'bold' });
    this.add.text(57, 82, 'TEXAS HOLD\'EM', { fontSize: '12px', color: '#8fa69f', letterSpacing: 4 });
    this.add.text(1140, 52, '♠ ♥ ♦ ♣', { fontSize: '19px', color: '#cfddd8' }).setOrigin(1, 0);
    this.add.text(600, 126, 'THE HOUSE', { fontSize: '13px', color: '#a7c8bd', letterSpacing: 3 }).setOrigin(.5);
    this.add.text(600, 514, 'YOU', { fontSize: '13px', color: '#f4d58d', letterSpacing: 3 }).setOrigin(.5);
    this.add.text(600, 287, 'COMMUNITY CARDS', { fontSize: '11px', color: '#9ab2aa', letterSpacing: 2 }).setOrigin(.5);
    this.status = this.add.text(600, 620, '', {
      fontSize: '17px',
      color: '#f1eee3',
      align: 'center',
      wordWrap: { width: 800 }
    }).setOrigin(.5).setDepth(30);
    this.info = this.add.text(56, 705, '', { fontSize: '14px', color: '#9ca9ad' });
    this.bank = this.add.text(1144, 705, '', { fontSize: '16px', color: '#f4d58d', fontStyle: 'bold' }).setOrigin(1, 0);
    this.houseBank = this.add.text(1144, 105, '', { fontSize: '13px', color: '#a7c8bd', fontStyle: 'bold' }).setOrigin(1, 0);
    this.handLabel = this.add.text(1144, 84, '', { fontSize: '13px', color: '#a7c8bd', align: 'right' }).setOrigin(1, 0);
    this.houseBlindBadge = this.makeBlindBadge(430, 154);
    this.playerBlindBadge = this.makeBlindBadge(430, 524);
  }

  drawChipStack(graphics, x, y) {
    for (let i = 0; i < 4; i++) {
      graphics.fillStyle(i % 2 === 0 ? 0xe4c96a : 0x7d3c32, 1);
      graphics.fillCircle(x, y - i * 5, 10);
      graphics.lineStyle(1, 0xf1e4bc, .9);
      graphics.strokeCircle(x, y - i * 5, 10);
    }
  }

  makeBlindBadge(x, y) {
    const badge = this.add.container(x, y).setDepth(20);
    const background = this.add.rectangle(0, 0, 82, 28, 0x161c20, 0.92)
      .setStrokeStyle(2, 0xe4c96a, 1);
    const label = this.add.text(0, 0, '', {
      fontSize: '12px',
      color: '#f4d58d',
      fontStyle: 'bold',
      align: 'center'
    }).setOrigin(.5);
    badge.add([background, label]);
    badge.label = label;
    return badge;
  }

  makeButton(x, y, w, h, label, callback, color = '#1e6655') {
    const bg = this.add.rectangle(x, y, w, h, Phaser.Display.Color.HexStringToColor(color).color).setInteractive({ useHandCursor: true });
    bg.setStrokeStyle(2, 0x73b9a1, .8);
    const text = this.add.text(x, y, label, { fontSize: '14px', color: '#f7f1df', fontStyle: 'bold' }).setOrigin(.5);
    bg.on('pointerover', () => bg.setFillStyle(0x2b8a70));
    bg.on('pointerout', () => bg.setFillStyle(Phaser.Display.Color.HexStringToColor(color).color));
    bg.on('pointerdown', callback);
    bg.label = text;
    bg.setActionVisible = visible => {
      bg.setVisible(visible);
      text.setVisible(visible);
    };
    return bg;
  }

  buildDeck() {
    return SUITS.flatMap(suit => RANKS.map(rank => ({ rank, suit, value: RANKS.indexOf(rank) + 2 })));
  }

  drawCard(deck) { return deck.splice(Phaser.Math.Between(0, deck.length - 1), 1)[0]; }

  startHand() {
    if (this.state.gameOver) return;
    const ante = this.state.bigBlind + this.state.smallBlind;
    if (this.state.bankroll < ante) { this.endGame('You cannot cover the blinds. The house takes the table.'); return; }
    if (this.state.houseBankroll < ante) { this.endGame('The house cannot cover the blinds. You win the table.'); return; }
    const deck = this.buildDeck();
    this.state.hands += 1;
    this.state.playerCards = [this.drawCard(deck), this.drawCard(deck)];
    this.state.houseCards = [this.drawCard(deck), this.drawCard(deck)];
    this.state.board = [this.drawCard(deck), this.drawCard(deck), this.drawCard(deck), this.drawCard(deck), this.drawCard(deck)];
    this.state.pot = 0;
    this.state.playerCommitted = 0;
    this.state.houseCommitted = 0;
    this.state.street = 'preflop';
    this.state.result = '';
    this.state.message = `Blinds are $${this.state.smallBlind} / $${this.state.bigBlind}. Your move.`;
    this.state.handActive = true;
    this.state.playerTurn = true;
    this.state.houseTurn = false;
    this.state.folded = false;
    this.collectBlind('player', this.state.smallBlind);
    this.collectBlind('house', this.state.bigBlind);
    this.refresh();
  }

  collectBlind(who, amount) {
    if (who === 'player') { this.state.bankroll -= amount; this.state.playerCommitted += amount; }
    else { this.state.houseBankroll -= amount; this.state.houseCommitted += amount; }
    this.state.pot += amount;
  }

  awardPotToPlayer() {
    this.state.bankroll += this.state.pot;
    this.state.pot = 0;
  }

  awardPotToHouse() {
    this.state.houseBankroll += this.state.pot;
    this.state.pot = 0;
  }

  fold() {
    if (!this.canAct()) return;
    this.state.folded = true;
    this.state.handActive = false;
    this.state.playerTurn = false;
    this.state.result = 'You folded — the house wins the pot.';
    this.state.message = this.state.result;
    this.awardPotToHouse();
    this.finishHand(false);
  }

  checkOrCall() {
    if (!this.canAct()) return;
    const callAmount = Math.max(0, this.state.houseCommitted - this.state.playerCommitted);
    if (callAmount > this.state.bankroll) { this.endGame('You do not have enough chips to call.'); return; }
    this.state.bankroll -= callAmount;
    this.state.playerCommitted += callAmount;
    this.state.pot += callAmount;
    this.state.message = callAmount ? `You called $${callAmount}.` : 'You checked.';
    this.advanceStreet();
  }

  bet() {
    if (!this.canAct()) return;
    const amount = 100;
    if (this.state.bankroll < amount) { this.endGame('You do not have enough chips for that bet.'); return; }
    this.state.bankroll -= amount;
    this.state.playerCommitted += amount;
    this.state.pot += amount;
    this.state.message = 'You bet $100. The house is thinking...';
    this.state.playerTurn = false;
    this.state.houseTurn = true;
    this.refresh();
    this.time.delayedCall(650, () => this.houseResponds());
  }

  houseResponds() {
    if (!this.state.handActive) return;
    const callAmount = Math.max(0, this.state.playerCommitted - this.state.houseCommitted);
    const houseStrength = evaluate([...this.state.houseCards, ...this.state.board.slice(0, this.visibleBoardCount())]);
    const shouldFold = houseStrength.score <= 1 &&
      this.state.playerCommitted >= this.state.houseCommitted + 100 &&
      Math.random() < .25;
    if (shouldFold) {
      this.state.handActive = false;
      this.state.result = 'The house folded — you win the pot!';
      this.state.message = this.state.result;
      this.awardPotToPlayer();
      this.finishHand(true);
      return;
    }

    if (callAmount > this.state.houseBankroll) {
      const allInAmount = this.state.houseBankroll;
      this.state.houseBankroll = 0;
      this.state.houseCommitted += allInAmount;
      this.state.pot += allInAmount;
      this.state.message = `The house called $${allInAmount} all-in.`;
    } else {
      this.state.houseBankroll -= callAmount;
      this.state.houseCommitted += callAmount;
      this.state.pot += callAmount;
      this.state.message = `The house called $${callAmount}.`;
    }

    if (this.state.houseBankroll === 0) {
      this.endGame('The house is out of money. You win the table.');
      return;
    }

    this.advanceStreet();
  }

  advanceStreet() {
    this.state.playerTurn = false;
    this.state.houseTurn = false;
    if (this.state.street === 'preflop') this.state.street = 'flop';
    else if (this.state.street === 'flop') this.state.street = 'turn';
    else if (this.state.street === 'turn') this.state.street = 'river';
    else { this.showdown(); return; }
    this.state.playerTurn = true;
    this.state.message = `${this.state.street[0].toUpperCase() + this.state.street.slice(1)} dealt. Your move.`;
    this.refresh();
  }

  visibleBoardCount() { return this.state.street === 'preflop' ? 0 : this.state.street === 'flop' ? 3 : this.state.street === 'turn' ? 4 : 5; }
  canAct() { return this.state.handActive && this.state.playerTurn && !this.state.gameOver; }

  showdown() {
    const player = evaluate([...this.state.playerCards, ...this.state.board]);
    const house = evaluate([...this.state.houseCards, ...this.state.board]);
    this.state.handActive = false;
    if (player.score > house.score) {
      this.state.result = `You win with ${player.name}!`;
      this.awardPotToPlayer();
    } else if (player.score < house.score) {
      this.state.result = `The house wins with ${house.name}.`;
      this.awardPotToHouse();
    } else {
      const playerShare = Math.floor(this.state.pot / 2);
      const houseShare = this.state.pot - playerShare;
      this.state.bankroll += playerShare;
      this.state.houseBankroll += houseShare;
      this.state.pot = 0;
      this.state.result = `Split pot — both players have ${player.name}.`;
    }
    this.state.message = this.state.result;
    this.finishHand(player.score >= house.score);
  }

  finishHand() {
    this.state.playerTurn = false;
    this.state.houseTurn = false;
    if (this.state.hands % 3 === 0) { this.state.smallBlind += 100; this.state.bigBlind += 100; this.state.message += ` Blinds rise to $${this.state.smallBlind} / $${this.state.bigBlind} next hand.`; }
    if (this.state.bankroll <= 0) this.endGame('Your bankroll is empty. The house takes the table.');
    else if (this.state.houseBankroll <= 0) this.endGame('The house is out of money. You win the table.');
    this.refresh();
  }

  endGame(message) { this.state.gameOver = true; this.state.handActive = false; this.state.playerTurn = false; this.state.message = message; this.refresh(); }

  refresh() {
    const s = this.state;
    this.clearCards();
    if (s.handActive || s.result) {
      this.renderCards(s.houseCards, 465, 180, s.handActive);
      this.renderCards(s.playerCards, 465, 550, false);
      this.renderCards(s.board.slice(0, this.visibleBoardCount()), 395, 350, false);
    }
    this.status.setText(s.result ? s.result : s.message);
    this.info.setText(`HAND ${s.hands}    •    BLINDS $${s.smallBlind} / $${s.bigBlind}    •    POT $${s.pot}`);
    this.bank.setText(`BANKROLL  $${s.bankroll}`);
    this.houseBank.setText(`HOUSE  $${s.houseBankroll}`);
    this.houseBlindBadge.setVisible(s.street !== 'waiting');
    this.playerBlindBadge.setVisible(s.street !== 'waiting');
    this.houseBlindBadge.label.setText(`BB  $${s.bigBlind}`);
    this.playerBlindBadge.label.setText(`SB  $${s.smallBlind}`);
    this.handLabel.setText(s.street === 'waiting' ? 'HEADS-UP TABLE' : s.street.toUpperCase());
    this.actionButtons.forEach(button => button.setActionVisible(this.canAct()));
    this.startButton.setActionVisible(!s.handActive && !s.gameOver);
    this.startButton.label.setText(s.hands ? 'DEAL NEXT HAND' : 'DEAL NEW HAND');
    if (s.gameOver) { this.startButton.setActionVisible(false); this.actionButtons.forEach(button => button.setActionVisible(false)); }
  }

  clearCards() { if (this.cardObjects) this.cardObjects.forEach(obj => obj.destroy()); this.cardObjects = []; }

  renderCards(cards, startX, y, hidden) {
    cards.forEach((card, i) => {
      const x = startX + (i * 74);
      const bg = this.add.rectangle(x, y, 64, 88, hidden ? 0x283d45 : 0xf8f3e8).setStrokeStyle(2, hidden ? 0x5c827b : 0xcbbd9b);
      const label = hidden ? '◆' : `${card.rank}\n${card.suit}`;
      const text = this.add.text(x, y, label, { fontSize: hidden ? '28px' : '23px', color: hidden ? '#79b29f' : (RED_SUITS.has(card.suit) ? '#b83b48' : '#1b2528'), fontStyle: 'bold', align: 'center' }).setOrigin(.5);
      this.cardObjects.push(bg, text);
    });
  }
}

// Evaluates the best five-card hand category available from the supplied cards.
function evaluate(cards) {
  const counts = new Map();
  cards.forEach(c => counts.set(c.value, (counts.get(c.value) || 0) + 1));
  const values = [...new Set(cards.map(c => c.value))].sort((a, b) => b - a);
  let straightHigh = 0;
  const run = [...values];
  if (run.includes(14)) run.push(1);
  for (let i = 0; i <= run.length - 5; i++) if (run.slice(i, i + 5).every((v, j) => v === run[i] - j)) straightHigh = Math.max(straightHigh, run[i]);
  const flushSuit = SUITS.find(s => cards.filter(c => c.suit === s).length >= 5);
  const flushCards = flushSuit ? cards.filter(c => c.suit === flushSuit).sort((a, b) => b.value - a.value) : [];
  const flushValues = flushCards.map(c => c.value);
  const flushRun = [...new Set(flushValues)];
  if (flushRun.includes(14)) flushRun.push(1);
  let straightFlushHigh = 0;
  for (let i = 0; i <= flushRun.length - 5; i++) if (flushRun.slice(i, i + 5).every((v, j) => v === flushRun[i] - j)) straightFlushHigh = Math.max(straightFlushHigh, flushRun[i]);
  if (straightFlushHigh) return { score: 8, name: 'a straight flush' };
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  if (groups[0]?.[1] === 4) return { score: 7, name: 'four of a kind' };
  if (groups[0]?.[1] === 3 && groups.some(g => g[1] >= 2 && g[0] !== groups[0][0])) return { score: 6, name: 'a full house' };
  if (flushSuit) return { score: 5, name: 'a flush' };
  if (straightHigh) return { score: 4, name: 'a straight' };
  if (groups[0]?.[1] === 3) return { score: 3, name: 'three of a kind' };
  if (groups.filter(g => g[1] === 2).length >= 2) return { score: 2, name: 'two pair' };
  if (groups[0]?.[1] === 2) return { score: 1, name: 'a pair' };
  return { score: 0, name: 'high card' };
}

new Phaser.Game({ type: Phaser.AUTO, width: WIDTH, height: HEIGHT, parent: 'phaser-game', scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, scene: PokerScene });
