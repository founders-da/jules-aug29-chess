document.addEventListener('DOMContentLoaded', () => {
    // Game elements
    const chessboard = document.getElementById('chessboard');
    const playerTurnDisplay = document.getElementById('player-turn');
    const pointsWhiteDisplay = document.getElementById('points-white');
    const pointsBlackDisplay = document.getElementById('points-black');
    const gameContainer = document.getElementById('game-container');

    // Customization modal elements
    const customizationModal = document.getElementById('customization-modal');
    const startGameBtn = document.getElementById('start-game-btn');
    const whitePiecesContainer = document.getElementById('white-pieces-container');
    const blackPiecesContainer = document.getElementById('black-pieces-container');
    const whitePointsAvailable = document.getElementById('white-points-available');
    const blackPointsAvailable = document.getElementById('black-points-available');

    const ABILITIES = {
        'knight-move': { name: 'Knight Move', description: 'Can also move like a knight.', cost: 4, restrictedTo: ['rook', 'bishop', 'queen', 'king'] },
        'diagonal-pawn': { name: 'Diagonal Pawn Move', description: 'Pawn can move one step diagonally forward.', cost: 2, restrictedTo: ['pawn'] }
    };

    let board = Array(8).fill(null).map(() => Array(8).fill(null));
    let customBoardConfig = Array(8).fill(null).map(() => Array(8).fill(null));

    let selectedPiece = null;
    let turn = 'white';
    let pointsWhite = 0;
    let pointsBlack = 0;
    let gameOver = false;
    let whiteCustomizationPoints = 20;
    let blackCustomizationPoints = 20;

    function createPiece(type, color) {
        const pieceDetails = {
            'p': { symbol: '♟', value: 1 }, 'r': { symbol: '♜', value: 5 }, 'n': { symbol: '♞', value: 3 }, 'b': { symbol: '♝', value: 3 }, 'q': { symbol: '♛', value: 9 }, 'k': { symbol: '♚', value: Infinity },
            'P': { symbol: '♙', value: 1 }, 'R': { symbol: '♖', value: 5 }, 'N': { symbol: '♘', value: 3 }, 'B': { symbol: '♗', value: 3 }, 'Q': { symbol: '♕', value: 9 }, 'K': { symbol: '♔', value: Infinity }
        };
        const key = color === 'white' ? type.toUpperCase() : type.toLowerCase();
        return { type: type.toLowerCase(), color: color, symbol: pieceDetails[key].symbol, value: pieceDetails[key].value, abilities: [], hasMoved: false };
    }

    function setupInitialBoardConfig() {
        const initialLayout = [['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],[null, null, null, null, null, null, null, null],[null, null, null, null, null, null, null, null],[null, null, null, null, null, null, null, null],[null, null, null, null, null, null, null, null],['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']];
        for (let i = 0; i < 8; i++) {
            for (let j = 0; j < 8; j++) {
                const char = initialLayout[i][j];
                if (char) {
                    const color = (char === char.toUpperCase()) ? 'white' : 'black';
                    customBoardConfig[i][j] = createPiece(char, color);
                }
            }
        }
    }

    function populateCustomizationModal() {
        [whitePiecesContainer, blackPiecesContainer].forEach(c => c.innerHTML = '');
        for (let i = 0; i < 8; i++) {
            for (let j = 0; j < 8; j++) {
                const piece = customBoardConfig[i][j];
                if (!piece) continue;

                const pieceItem = document.createElement('div');
                pieceItem.className = 'piece-customize-item';
                const title = document.createElement('h4');
                title.innerHTML = `<span>${piece.symbol}</span> ${piece.type.charAt(0).toUpperCase() + piece.type.slice(1)}`;
                pieceItem.appendChild(title);

                Object.entries(ABILITIES).forEach(([key, ability]) => {
                    if (ability.restrictedTo && !ability.restrictedTo.includes(piece.type)) return;

                    const abilityLabel = document.createElement('label');
                    const checkbox = document.createElement('input');
                    checkbox.type = 'checkbox';
                    checkbox.dataset.ability = key;
                    checkbox.dataset.cost = ability.cost;
                    checkbox.dataset.row = i;
                    checkbox.dataset.col = j;
                    checkbox.addEventListener('change', handleAbilityChange);

                    abilityLabel.appendChild(checkbox);
                    abilityLabel.append(` ${ability.name} (${ability.cost} pts)`);
                    pieceItem.appendChild(abilityLabel);
                });

                if (piece.color === 'white') whitePiecesContainer.appendChild(pieceItem);
                else blackPiecesContainer.appendChild(pieceItem);
            }
        }
    }

    function handleAbilityChange(event) {
        const checkbox = event.target;
        const { ability, cost, row, col } = checkbox.dataset;
        const piece = customBoardConfig[row][col];
        const pointsTracker = piece.color === 'white' ? 'whiteCustomizationPoints' : 'blackCustomizationPoints';
        const currentPoints = piece.color === 'white' ? whiteCustomizationPoints : blackCustomizationPoints;

        if (checkbox.checked) {
            if (currentPoints >= cost) {
                if (piece.color === 'white') whiteCustomizationPoints -= cost; else blackCustomizationPoints -= cost;
                piece.abilities.push(ability);
            } else {
                checkbox.checked = false;
                alert("Not enough points!");
            }
        } else {
            if (piece.color === 'white') whiteCustomizationPoints += parseInt(cost); else blackCustomizationPoints += parseInt(cost);
            piece.abilities = piece.abilities.filter(a => a !== ability);
        }
        updatePointsDisplay();
    }

    function updatePointsDisplay() {
        whitePointsAvailable.textContent = whiteCustomizationPoints;
        blackPointsAvailable.textContent = blackCustomizationPoints;
    }

    function startGame() {
        board = JSON.parse(JSON.stringify(customBoardConfig));
        board.forEach((row, r) => {
            row.forEach((piece, c) => {
                if (piece && piece.abilities.length > 0) {
                    board[r][c].symbol += '*';
                }
            });
        });
        customizationModal.style.display = 'none';
        gameContainer.style.display = 'flex';
        renderBoard();
    }

    startGameBtn.addEventListener('click', startGame);

    function renderBoard() {
        chessboard.innerHTML = '';
        for (let i = 0; i < 8; i++) {
            for (let j = 0; j < 8; j++) {
                const square = document.createElement('div');
                square.classList.add('square');
                square.classList.add((i + j) % 2 === 0 ? 'white' : 'black');
                square.dataset.row = i;
                square.dataset.col = j;

                const piece = board[i][j];
                if (piece) {
                    const pieceElement = document.createElement('div');
                    pieceElement.classList.add('piece');
                    pieceElement.textContent = piece.symbol;
                    pieceElement.dataset.row = i;
                    pieceElement.dataset.col = j;
                    if (piece.color === turn && !gameOver) {
                        pieceElement.classList.add('draggable');
                    }
                    square.appendChild(pieceElement);
                }
                chessboard.appendChild(square);
            }
        }
        addEventListeners();
        updateGameInfo();
    }

    function addEventListeners() {
        document.querySelectorAll('.piece.draggable').forEach(p => p.addEventListener('click', selectPiece));
        document.querySelectorAll('.square').forEach(s => s.addEventListener('click', movePiece));
    }

    function selectPiece(event) {
        if (gameOver) return;
        event.stopPropagation();
        const row = parseInt(event.target.dataset.row);
        const col = parseInt(event.target.dataset.col);
        const piece = board[row][col];

        if (selectedPiece && selectedPiece.row === row && selectedPiece.col === col) {
            selectedPiece = null;
            removeHighlights();
            return;
        }

        if (piece && piece.color === turn) {
            selectedPiece = { piece, row, col };
            highlightValidMoves(row, col, piece);
        }
    }

    function removeHighlights() {
        document.querySelectorAll('.highlight').forEach(s => s.classList.remove('highlight'));
    }

    function highlightValidMoves(row, col, piece) {
        removeHighlights();
        getValidMoves(row, col, piece).forEach(move => {
            document.querySelector(`.square[data-row='${move.row}'][data-col='${move.col}']`)?.classList.add('highlight');
        });
    }

    function movePiece(event) {
        if (!selectedPiece || gameOver) return;
        const targetSquare = event.target.closest('.square');
        if (!targetSquare) return;
        const toRow = parseInt(targetSquare.dataset.row);
        const toCol = parseInt(targetSquare.dataset.col);

        const validMoves = getValidMoves(selectedPiece.row, selectedPiece.col, selectedPiece.piece);
        const isValidMove = validMoves.some(m => m.row === toRow && m.col === toCol);

        if (isValidMove) {
            const { piece, row: fromRow, col: fromCol } = selectedPiece;
            const capturedPiece = board[toRow][toCol];
            if (capturedPiece) {
                if (turn === 'white') pointsWhite += capturedPiece.value; else pointsBlack += capturedPiece.value;
            }

            board[toRow][toCol] = piece;
            board[fromRow][fromCol] = null;
            piece.hasMoved = true;

            selectedPiece = null;
            removeHighlights();
            switchTurn();

            const opponentColor = turn;
            if (isCheckmate(opponentColor)) {
                gameOver = true;
                const winner = turn === 'white' ? 'Black' : 'White';
                setTimeout(() => alert(`Checkmate! ${winner} wins!`), 100);
                if (winner === 'White') pointsWhite += 100; else pointsBlack += 100;
            } else if (isStalemate(opponentColor)) {
                gameOver = true;
                setTimeout(() => alert("Stalemate!"), 100);
            }
            renderBoard();
        } else {
            const clickedPieceEl = event.target.closest('.piece');
            if (clickedPieceEl) {
                const row = parseInt(clickedPieceEl.dataset.row);
                const col = parseInt(clickedPieceEl.dataset.col);
                const clickedPiece = board[row][col];
                if (clickedPiece && clickedPiece.color === turn) {
                    selectPiece(event);
                    return;
                }
            }
            selectedPiece = null;
            removeHighlights();
        }
    }

    function switchTurn() {
        turn = (turn === 'white') ? 'black' : 'white';
    }

    function updateGameInfo() {
        playerTurnDisplay.textContent = `Turn: ${gameOver ? 'Game Over' : turn.charAt(0).toUpperCase() + turn.slice(1)}`;
        pointsWhiteDisplay.textContent = `White's Points: ${pointsWhite}`;
        pointsBlackDisplay.textContent = `Black's Points: ${pointsBlack}`;
    }

    function getValidMoves(row, col, piece) {
        const pseudoLegalMoves = _getPseudoLegalMoves(row, col, piece, board);
        return pseudoLegalMoves.filter(move => {
            const tempBoard = JSON.parse(JSON.stringify(board));
            tempBoard[move.row][move.col] = tempBoard[row][col];
            tempBoard[row][col] = null;
            return !isKingInCheck(piece.color, tempBoard);
        });
    }

    function _getPseudoLegalMoves(row, col, piece, boardState) {
        let moves = [];
        switch (piece.type) {
            case 'pawn': moves.push(...getPawnMoves(row, col, piece, boardState)); break;
            case 'rook': moves.push(...getSlidingMoves(row, col, piece, boardState, [[-1, 0], [1, 0], [0, -1], [0, 1]])); break;
            case 'knight': moves.push(...getKnightMoves(row, col, piece, boardState)); break;
            case 'bishop': moves.push(...getSlidingMoves(row, col, piece, boardState, [[-1, -1], [-1, 1], [1, -1], [1, 1]])); break;
            case 'queen': moves.push(...getSlidingMoves(row, col, piece, boardState, [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]])); break;
            case 'king': moves.push(...getKingMoves(row, col, piece, boardState)); break;
        }

        if (piece.abilities.includes('knight-move') && piece.type !== 'knight') {
            moves.push(...getKnightMoves(row, col, piece, boardState));
        }
        if (piece.abilities.includes('diagonal-pawn') && piece.type === 'pawn') {
            const dir = piece.color === 'white' ? -1 : 1;
            [col - 1, col + 1].forEach(c => {
                if (isValid(row + dir, c) && !boardState[row + dir][c]) {
                    moves.push({ row: row + dir, col: c });
                }
            });
        }

        const uniqueMoveStrings = new Set(moves.map(m => `${m.row},${m.col}`));
        return Array.from(uniqueMoveStrings).map(s => {
            const [row, col] = s.split(',');
            return { row: parseInt(row), col: parseInt(col) };
        });
    }

    function getPawnMoves(row, col, piece, boardState) {
        const moves = [];
        const dir = piece.color === 'white' ? -1 : 1;
        if (isValid(row + dir, col) && !boardState[row + dir][col]) {
            moves.push({ row: row + dir, col });
            if (!piece.hasMoved && isValid(row + 2 * dir, col) && !boardState[row + 2 * dir][col]) {
                moves.push({ row: row + 2 * dir, col });
            }
        }
        [col - 1, col + 1].forEach(c => {
            if (isValid(row + dir, c) && boardState[row + dir][c] && isOpponent(row + dir, c, piece.color, boardState)) {
                moves.push({ row: row + dir, col: c });
            }
        });
        return moves;
    }

    function getKnightMoves(row, col, piece, boardState) {
        const moves = [];
        const directions = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
        directions.forEach(([dr, dc]) => {
            const newRow = row + dr, newCol = col + dc;
            if (isValid(newRow, newCol) && (!boardState[newRow][newCol] || isOpponent(newRow, newCol, piece.color, boardState))) {
                moves.push({ row: newRow, col: newCol });
            }
        });
        return moves;
    }

    function getKingMoves(row, col, piece, boardState) {
        const moves = [];
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]];
        directions.forEach(([dr, dc]) => {
            const newRow = row + dr, newCol = col + dc;
            if (isValid(newRow, newCol) && (!boardState[newRow][newCol] || isOpponent(newRow, newCol, piece.color, boardState))) {
                moves.push({ row: newRow, col: newCol });
            }
        });
        return moves;
    }

    function getSlidingMoves(row, col, piece, boardState, directions) {
        const moves = [];
        directions.forEach(([dr, dc]) => {
            let newRow = row + dr, newCol = col + dc;
            while (isValid(newRow, newCol)) {
                if (boardState[newRow][newCol]) {
                    if (isOpponent(newRow, newCol, piece.color, boardState)) moves.push({ row: newRow, col: newCol });
                    break;
                }
                moves.push({ row: newRow, col: newCol });
                newRow += dr; newCol += dc;
            }
        });
        return moves;
    }

    function isKingInCheck(color, boardState) {
        const kingPos = findKing(color, boardState);
        if (!kingPos) return true;
        const opponentColor = color === 'white' ? 'black' : 'white';
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = boardState[r][c];
                if (piece && piece.color === opponentColor) {
                    if (_getPseudoLegalMoves(r, c, piece, boardState).some(m => m.row === kingPos.row && m.col === kingPos.col)) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    function isCheckmate(color) {
        return isKingInCheck(color, board) && hasNoValidMoves(color);
    }

    function isStalemate(color) {
        return !isKingInCheck(color, board) && hasNoValidMoves(color);
    }

    function hasNoValidMoves(color) {
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = board[r][c];
                if (piece && piece.color === color && getValidMoves(r, c, piece).length > 0) {
                    return false;
                }
            }
        }
        return true;
    }

    function findKing(color, boardState) {
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = boardState[r][c];
                if (piece && piece.type === 'king' && piece.color === color) return { row: r, col: c };
            }
        }
        return null;
    }

    function isOpponent(row, col, color, boardState) {
        const piece = boardState[row][col];
        return piece && piece.color !== color;
    }

    function isValid(row, col) {
        return row >= 0 && row < 8 && col >= 0 && col < 8;
    }

    // Initial setup
    gameContainer.style.display = 'none';
    setupInitialBoardConfig();
    populateCustomizationModal();
    updatePointsDisplay();
});
