  const canvas = document.getElementById("gameCanvas");
        const ctx = canvas.getContext("2d");
        const nextCanvas = document.getElementById("nextCanvas");
        const nextCtx = nextCanvas.getContext("2d");
        const scoreEl = document.getElementById("score");
        const levelEl = document.getElementById("level");
        const highScoreEl = document.getElementById("highScore");
        
        // Game constants
        const ROWS = 20;
        const COLS = 10;
        const BLOCK_SIZE = 30;
        
        // Game state
        let board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
        const colors = ["#000", "#f00", "#0f0", "#00f", "#ff0", "#f0f", "#0ff", "#fff"];
        
        // Tetromino shapes
        const SHAPES = [
            [],
            [[1, 1, 1, 1]], // I
            [[2, 2], [2, 2]], // O
            [[0, 3, 0], [3, 3, 3]], // T
            [[0, 4, 4], [4, 4, 0]], // S
            [[5, 5, 0], [0, 5, 5]], // Z
            [[6, 0, 0], [6, 6, 6]], // J
            [[0, 0, 7], [7, 7, 7]] // L
        ];
        
        let current, next, gameOver, score, level, highScore, dropInterval, dropCounter;
        
        // Initialize the game
        function initGame() {
            board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
            score = 0;
            level = 1;
            highScore = localStorage.getItem("highScore") || 0;
            dropInterval = 1000;
            dropCounter = 0;
            gameOver = false;
            
            current = randomShape();
            next = randomShape();
            
            updateScore();
            draw();
        }
        
        // Generate a random tetromino
        function randomShape() {
            const id = Math.floor(Math.random() * 7) + 1;
            return { 
                shape: SHAPES[id], 
                x: Math.floor(COLS/2) - 1, 
                y: 0, 
                id 
            };
        }
        
        // Draw a single block
        function drawBlock(ctx, x, y, color) {
            ctx.fillStyle = color;
            ctx.fillRect(x*BLOCK_SIZE, y*BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
            ctx.strokeStyle = "#222";
            ctx.strokeRect(x*BLOCK_SIZE, y*BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
        }
        
        // Draw the game board
        function draw() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            // Draw the board
            for(let r = 0; r < ROWS; r++) {
                for(let c = 0; c < COLS; c++) {
                    if(board[r][c]) {
                        drawBlock(ctx, c, r, colors[board[r][c]]);
                    }
                }
            }
            
            // Draw the current piece
            drawShape(current, ctx);
            
            // Draw the next piece preview
            drawNext();
        }
        
        // Draw a tetromino
        function drawShape(piece, ctx) {
            piece.shape.forEach((row, y) => {
                row.forEach((val, x) => {
                    if(val) {
                        drawBlock(ctx, piece.x + x, piece.y + y, colors[val]);
                    }
                });
            });
        }
        
        // Draw the next piece preview
        function drawNext() {
            nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
            
            // Center the next piece in the preview
            const offsetX = (nextCanvas.width / BLOCK_SIZE - next.shape[0].length) / 2;
            const offsetY = (nextCanvas.height / BLOCK_SIZE - next.shape.length) / 2;
            
            next.shape.forEach((row, y) => {
                row.forEach((val, x) => {
                    if(val) {
                        drawBlock(nextCtx, offsetX + x, offsetY + y, colors[val]);
                    }
                });
            });
        }
        
        // Merge the current piece with the board
        function merge(board, piece) {
            piece.shape.forEach((row, y) => {
                row.forEach((val, x) => {
                    if(val) {
                        board[y + piece.y][x + piece.x] = val;
                    }
                });
            });
        }
        
        // Check for collisions
        function collide(board, piece) {
            for(let y = 0; y < piece.shape.length; y++) {
                for(let x = 0; x < piece.shape[y].length; x++) {
                    if(piece.shape[y][x] && 
                       (piece.y + y >= ROWS || 
                        piece.x + x < 0 || 
                        piece.x + x >= COLS || 
                        board[piece.y + y][piece.x + x])) {
                        return true;
                    }
                }
            }
            return false;
        }
        
        // Rotate a tetromino
        function rotate(piece) {
            const N = piece.shape.length;
            const newShape = piece.shape[0].map((_, i) => 
                piece.shape.map(row => row[i]).reverse()
            );
            return newShape;
        }
        
        // Move the current piece horizontally
        function move(dir) {
            current.x += dir;
            if(collide(board, current)) {
                current.x -= dir;
            }
            draw();
        }
        
        // Move the current piece down
        function drop() {
            current.y++;
            if(collide(board, current)) {
                current.y--;
                merge(board, current);
                sweep();
                current = next;
                next = randomShape();
                
                if(collide(board, current)) {
                    gameOver = true;
                    alert("Game Over! Your score: " + score);
                    initGame();
                }
            }
            dropCounter = 0;
            draw();
        }
        
        // Hard drop - instantly drop the piece
        function hardDrop() {
            while(!collide(board, current)) {
                current.y++;
            }
            current.y--;
            merge(board, current);
            sweep();
            current = next;
            next = randomShape();
            
            if(collide(board, current)) {
                gameOver = true;
                alert("Game Over! Your score: " + score);
                initGame();
            }
            draw();
        }
        
        // Clear completed lines and update score
        function sweep() {
            let lines = 0;
            
            outer: for(let y = ROWS - 1; y >= 0; y--) {
                for(let x = 0; x < COLS; x++) {
                    if(board[y][x] === 0) {
                        continue outer;
                    }
                }
                
                // Remove the completed line
                const row = board.splice(y, 1)[0].fill(0);
                board.unshift(row);
                lines++;
                y++; // Check the same row again
            }
            
            if(lines > 0) {
                // Update score based on lines cleared
                score += lines * 100 * level;
                level = Math.floor(score / 1000) + 1;
                dropInterval = 1000 - (level - 1) * 100;
                if (dropInterval < 100) dropInterval = 100; // Minimum drop interval
                
                updateScore();
            }
        }
        
        // Update the score display
        function updateScore() {
            scoreEl.textContent = score;
            levelEl.textContent = level;
            
            if(score > highScore) {
                highScore = score;
                localStorage.setItem("highScore", highScore);
            }
            
            highScoreEl.textContent = highScore;
        }
        
        // Rotate the current piece
        function rotateShape() {
            const rotated = rotate(current);
            const oldShape = current.shape;
            current.shape = rotated;
            
            if(collide(board, current)) {
                current.shape = oldShape;
            }
            
            draw();
        }
        
        // Event listeners for keyboard controls
        document.addEventListener("keydown", e => {
            if(gameOver) return;
            
            if(e.key === "ArrowLeft") move(-1);
            if(e.key === "ArrowRight") move(1);
            if(e.key === "ArrowDown") drop();
            if(e.key === "ArrowUp") rotateShape();
            if(e.key === " ") hardDrop(); // Space bar for hard drop
        });
        
        // Event listeners for button controls
        document.getElementById("RL").addEventListener("click", () => {
            if(gameOver) return;
            
            // Rotate left (3 right rotations)
            for(let i = 0; i < 3; i++) {
                current.shape = rotate(current);
            }
            
            if(collide(board, current)) {
                // Undo if collision
                current.shape = rotate(current);
            }
            
            draw();
        });
        
        document.getElementById("RR").addEventListener("click", () => {
            if(gameOver) return;
            rotateShape();
        });
        
        document.getElementById("down").addEventListener("click", () => {
            if(gameOver) return;
            hardDrop();
        });
        
        document.getElementById("start").addEventListener("click", () => {
            initGame();
        });
        
        // Game loop
        let lastTime = 0;
        function update(time = 0) {
            const deltaTime = time - lastTime;
            lastTime = time;
            
            if(!gameOver) {
                dropCounter += deltaTime;
                if(dropCounter > dropInterval) {
                    drop();
                }
                
                draw();
            }
            
            requestAnimationFrame(update);
        }
        
        // Initialize and start the game
        initGame();
        update();