const API_BASE = 'http://localhost:3000';

const ATTRIBUTES = [
    { key: 'altura', label: 'Altura' },
    { key: 'comprimento', label: 'Comprimento' },
    { key: 'peso', label: 'Peso' },
    { key: 'velocidade', label: 'Velocidade' },
    { key: 'agilidade', label: 'Agilidade' },
    { key: 'longevidade', label: 'Longevidade' },
    { key: 'numero_magico', label: 'Número Mágico' },
    { key: 'fama', label: 'Fama' },
];

const state = {
    players: [],
    turn: 0,
    pot: [],
    phase: 'setup',
    deckType: 'random',
    lastBattle: null,
};

document.addEventListener('DOMContentLoaded', () => {
    const setupForm = document.getElementById('setup-form');
    const nextBtn = document.getElementById('next-btn');
    const restartBtn = document.getElementById('restart-btn');
    const backBtn = document.getElementById('back-btn');

    setupForm.addEventListener('submit', handleSetup);
    nextBtn.addEventListener('click', nextRound);
    restartBtn.addEventListener('click', resetGame);
    backBtn.addEventListener('click', resetGame);
});

function handleSetup(event) {
    event.preventDefault();
    const player1 = document.getElementById('player1').value.trim();
    const player2 = document.getElementById('player2').value.trim();
    const cardCount = parseInt(document.getElementById('card-count').value, 10);
    const deckType = document.querySelector('input[name="deckType"]:checked').value;
    const errorEl = document.getElementById('setup-error');

    errorEl.textContent = '';

    if (!player1 || !player2) {
        errorEl.textContent = 'Informe os nomes dos dois players.';
        return;
    }

    if (!cardCount || cardCount < 2) {
        errorEl.textContent = 'Informe uma quantidade válida de cartas (mínimo 2).';
        return;
    }

    state.deckType = deckType;
    startGame(player1, player2, cardCount);
}

function startGame(player1, player2, totalCards) {
    const url = state.deckType === 'top'
        ? `${API_BASE}/dinos/top/fama/${totalCards}`
        : `${API_BASE}/dinos/random/${totalCards}`;

    fetch(url)
        .then((res) => {
            if (!res.ok) throw new Error('Falha ao obter cartas');
            return res.json();
        })
        .then((cards) => {
            const half = Math.ceil(cards.length / 2);
            const deck1 = cards.slice(0, half);
            const deck2 = cards.slice(half);

            state.players = [
                { name: player1, deck: deck1 },
                { name: player2, deck: deck2 },
            ];
            state.turn = 0;
            state.pot = [];
            state.phase = 'choose';
            state.lastBattle = null;

            showGameScreen();
            render();
        })
        .catch((err) => {
            document.getElementById('setup-error').textContent = 'Erro ao carregar cartas. Verifique se o backend está rodando.';
            console.error(err);
        });
}

function showGameScreen() {
    document.getElementById('setup-screen').classList.add('hidden');
    document.getElementById('game-screen').classList.remove('hidden');
}

function resetGame() {
    state.players = [];
    state.turn = 0;
    state.pot = [];
    state.phase = 'setup';
    state.lastBattle = null;

    document.getElementById('setup-screen').classList.remove('hidden');
    document.getElementById('game-screen').classList.add('hidden');
    document.getElementById('setup-error').textContent = '';
    document.getElementById('setup-form').reset();
    document.getElementById('card-count').value = 10;
}

function render() {
    const player1 = state.players[0];
    const player2 = state.players[1];
    const current = state.players[state.turn];
    const opponent = state.players[1 - state.turn];

    document.getElementById('player1-name').textContent = player1.name;
    document.getElementById('player2-name').textContent = player2.name;
    document.getElementById('player1-count').textContent = player1.deck.length;
    document.getElementById('player2-count').textContent = player2.deck.length;
    document.getElementById('turn-name').textContent = current.name;

    const resultEl = document.getElementById('round-result');
    resultEl.textContent = state.lastBattle ? state.lastBattle.message : '';

    const nextBtn = document.getElementById('next-btn');
    const restartBtn = document.getElementById('restart-btn');
    const backBtn = document.getElementById('back-btn');

    if (player1.deck.length === 0 || player2.deck.length === 0) {
        const winner = player1.deck.length === 0 ? player2.name : player1.name;
        resultEl.textContent = `${winner} venceu o jogo!`;
        nextBtn.classList.add('hidden');
        restartBtn.classList.remove('hidden');
        backBtn.classList.remove('hidden');

        renderCard('player1', player1.deck[0] || null, false);
        renderCard('player2', player2.deck[0] || null, false);
        return;
    }

    restartBtn.classList.add('hidden');
    backBtn.classList.remove('hidden');

    if (state.phase === 'choose') {
        nextBtn.classList.add('hidden');
        renderCard('player1', player1.deck[0] || null, state.turn !== 0);
        renderCard('player2', player2.deck[0] || null, state.turn !== 1);
    } else {
        nextBtn.classList.remove('hidden');
        renderCard('player1', player1.deck[0] || null, false);
        renderCard('player2', player2.deck[0] || null, false);
    }
}

function renderCard(slotId, card, hideDefaults = false) {
    const container = document.getElementById(`card-${slotId}`);
    container.innerHTML = '';

    if (!card) {
        container.innerHTML = '<div class="card"><p class="muted">Sem carta</p></div>';
        return;
    }

    const cardElement = document.createElement('div');
    cardElement.className = 'card';

    if (hideDefaults) {
        cardElement.classList.add('card-back');
        cardElement.innerHTML = `<h3>Carta virada</h3><p class="muted">Aguardando...</p>`;
        container.appendChild(cardElement);
        return;
    }

    const title = document.createElement('h3');
    title.textContent = card.nome;
    cardElement.appendChild(title);

    ATTRIBUTES.forEach((attr) => {
        const row = document.createElement('div');
        row.className = 'attribute';

        const label = document.createElement('span');
        label.textContent = `${attr.label}:`;

        const value = document.createElement('span');
        value.textContent = card[attr.key] ?? '—';

        row.appendChild(label);
        row.appendChild(value);

        if (state.phase === 'choose' && state.players[state.turn].deck[0] === card) {
            const btn = document.createElement('button');
            btn.textContent = 'Desafiar';
            btn.onclick = () => playAttribute(attr.key);
            row.appendChild(btn);
        }

        cardElement.appendChild(row);
    });

    container.appendChild(cardElement);
}

function playAttribute(attribute) {
    const current = state.players[state.turn];
    const opponent = state.players[1 - state.turn];

    const cardA = current.deck.shift();
    const cardB = opponent.deck.shift();

    const valueA = Number(cardA[attribute] ?? 0);
    const valueB = Number(cardB[attribute] ?? 0);

    state.pot.push(cardA, cardB);

    let message;
    let winnerIndex = null;

    if (valueA > valueB) {
        winnerIndex = state.turn;
        message = `${current.name} venceu a rodada! (${valueA} x ${valueB})`;
    } else if (valueB > valueA) {
        winnerIndex = 1 - state.turn;
        message = `${opponent.name} venceu a rodada! (${valueB} x ${valueA})`;
    } else {
        message = `Empate! As cartas ficam na mesa. Próxima carta serve.`;
        state.phase = 'choose';
        state.lastBattle = { message };
        render();
        return;
    }

    const winnerDeck = state.players[winnerIndex].deck;
    winnerDeck.push(...state.pot);
    state.pot = [];

    state.lastBattle = { message };
    state.turn = winnerIndex;
    state.phase = 'result';
    render();
}

function nextRound() {
    state.phase = 'choose';
    state.lastBattle = null;
    render();
}