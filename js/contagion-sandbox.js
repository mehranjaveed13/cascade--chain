/* ==========================================================================
   RelayChain Social Contagion Simulator
   Models how civic habits (solar adoption, volunteering) cascade through
   neighborhoods. Handles high-DPI canvases, custom node rendering,
   energy-beam signal propagation, and real-time canvas line chart drawing.
   ========================================================================== */

import { sounds } from '../app.js';

// Simulation Configuration
const GRID_SIZE = 10; // 10x10 households = 100
let houses = [];
let simHistory = []; // Tracks historical active counts for the graph
let isRunning = false;
let simInterval = null;
let particleSignals = []; // Visual energy pulses flying between houses

// Canvas elements
let gridCanvas = null;
let gridCtx = null;
let chartCanvas = null;
let chartCtx = null;

// Sliders and displays
let inspirationSlider, pressureSlider, frictionSlider;
let inspirationVal, pressureVal, frictionVal;
let startBtn, resetBtn;
let lblTotal, lblActive, lblState;

document.addEventListener('DOMContentLoaded', () => {
    // Cache selectors
    gridCanvas = document.getElementById('contagion-canvas');
    chartCanvas = document.getElementById('contagion-chart-canvas');
    
    inspirationSlider = document.getElementById('slider-inspiration');
    pressureSlider = document.getElementById('slider-pressure');
    frictionSlider = document.getElementById('slider-friction');

    inspirationVal = document.getElementById('val-inspiration');
    pressureVal = document.getElementById('val-pressure');
    frictionVal = document.getElementById('val-friction');

    startBtn = document.getElementById('btn-sim-start');
    resetBtn = document.getElementById('btn-sim-reset');

    lblTotal = document.getElementById('sim-lbl-total');
    lblActive = document.getElementById('sim-lbl-active');
    lblState = document.getElementById('sim-lbl-state');

    if (!gridCanvas || !chartCanvas) return;

    gridCtx = gridCanvas.getContext('2d');
    chartCtx = chartCanvas.getContext('2d');

    // Bind slider events
    inspirationSlider.addEventListener('input', () => {
        inspirationVal.textContent = `${inspirationSlider.value}%`;
    });
    pressureSlider.addEventListener('input', () => {
        pressureVal.textContent = `${pressureSlider.value} neighbor${pressureSlider.value > 1 ? 's' : ''}`;
    });
    frictionSlider.addEventListener('input', () => {
        frictionVal.textContent = `${frictionSlider.value}%`;
    });

    // Control buttons
    startBtn.addEventListener('click', toggleSimulation);
    resetBtn.addEventListener('click', resetSimulation);

    // Click on canvas to spark a node
    gridCanvas.addEventListener('click', handleGridClick);

    // Initial setup
    setupGrid();
    resizeCanvases();
    resetSimulation();

    // Resize triggers
    window.addEventListener('resize', resizeCanvases);
    window.addEventListener('resize-sandbox-canvas', () => {
        setTimeout(resizeCanvases, 50); // slight delay for layout recalculations
    });

    // High performance animation loop for drawing pulses
    requestAnimationFrame(renderLoop);
});

// Setup grid layout coordinates
function setupGrid() {
    houses = [];
    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            houses.push({
                row: r,
                col: c,
                active: false,
                sparkTime: 0,
                pulseScale: 1
            });
        }
    }
}

// Adjust canvas dimensions for high DPI retina screens
function resizeCanvases() {
    const scale = window.devicePixelRatio || 1;
    
    // 1. Grid Canvas Resize
    const gridRect = gridCanvas.parentElement.getBoundingClientRect();
    gridCanvas.width = gridRect.width * scale;
    gridCanvas.height = 350 * scale;
    gridCanvas.style.width = `${gridRect.width}px`;
    gridCanvas.style.height = `350px`;
    gridCtx.scale(scale, scale);

    // 2. Chart Canvas Resize
    const chartRect = chartCanvas.parentElement.getBoundingClientRect();
    chartCanvas.width = chartRect.width * scale;
    chartCanvas.height = 120 * scale;
    chartCanvas.style.width = `${chartRect.width}px`;
    chartCanvas.style.height = `120px`;
    chartCtx.scale(scale, scale);

    drawGrid();
    drawChart();
}

// Locate clicked house
function handleGridClick(e) {
    const rect = gridCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const scaleX = gridCanvas.width / (window.devicePixelRatio || 1) / rect.width;
    const scaleY = gridCanvas.height / (window.devicePixelRatio || 1) / rect.height;
    
    const clickX = x * scaleX;
    const clickY = y * scaleY;

    // Calculate dimensions
    const width = gridCanvas.width / (window.devicePixelRatio || 1);
    const height = gridCanvas.height / (window.devicePixelRatio || 1);
    const cellW = width / GRID_SIZE;
    const cellH = height / GRID_SIZE;

    const col = Math.floor(clickX / cellW);
    const row = Math.floor(clickY / cellH);

    if (row >= 0 && row < GRID_SIZE && col >= 0 && col < GRID_SIZE) {
        const index = row * GRID_SIZE + col;
        const house = houses[index];
        house.active = !house.active;
        
        if (house.active) {
            house.pulseScale = 2.0; // ripple scale trigger
            sounds.playSpark();
            // Spawn spark signals
            spawnBeamSignals(house);
        } else {
            sounds.playClick();
        }
        
        updateSimMetrics();
        drawGrid();
        drawChart();
    }
}

// Visual beams extending outward when a node is triggered
function spawnBeamSignals(source) {
    const neighbors = getNeighbors(source);
    neighbors.forEach(n => {
        particleSignals.push({
            sx: source.col,
            sy: source.row,
            tx: n.col,
            ty: n.row,
            progress: 0,
            color: 'var(--accent)'
        });
    });
}

// Get adjacent grids (Moore Neighborhood: 8 surrounding cells)
function getNeighbors(house) {
    const list = [];
    const dirs = [
        [-1,-1], [-1,0], [-1,1],
        [0,-1],          [0,1],
        [1,-1],  [1,0],  [1,1]
    ];
    dirs.forEach(d => {
        const r = house.row + d[0];
        const c = house.col + d[1];
        if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
            list.push(houses[r * GRID_SIZE + c]);
        }
    });
    return list;
}

// Run simulation loop step
function simulateStep() {
    const inspirationRate = parseInt(inspirationSlider.value) / 100;
    const pressureThreshold = parseInt(pressureSlider.value);
    const decayRate = parseInt(frictionSlider.value) / 100;

    // Allocate next state
    const nextStates = houses.map(h => h.active);

    houses.forEach((house, index) => {
        const neighbors = getNeighbors(house);
        const activeNeighborsCount = neighbors.filter(n => n.active).length;

        if (house.active) {
            // Decay condition: social friction if isolated
            if (activeNeighborsCount < 2 && Math.random() < decayRate) {
                nextStates[index] = false;
            }
        } else {
            // Spread condition 1: peer pressure threshold (automatic trigger)
            if (activeNeighborsCount >= pressureThreshold) {
                nextStates[index] = true;
                spawnBeamSignals(house);
            }
            // Spread condition 2: random neighborhood inspiration
            else if (activeNeighborsCount > 0 && Math.random() < (inspirationRate * activeNeighborsCount)) {
                nextStates[index] = true;
                spawnBeamSignals(house);
            }
        }
    });

    // Detect if state actually changed to track simulation completeness
    let changed = false;
    houses.forEach((h, index) => {
        if (h.active !== nextStates[index]) {
            changed = true;
            if (nextStates[index]) {
                h.pulseScale = 2.0; // trigger glowing pulse
            }
        }
        h.active = nextStates[index];
    });

    // Record history
    const activeCount = houses.filter(h => h.active).length;
    simHistory.push(activeCount);
    if (simHistory.length > 50) simHistory.shift(); // keep graph rolling

    // Audio tick
    if (activeCount > 0 && changed) {
        sounds.playTick();
    }

    updateSimMetrics();
    drawGrid();
    drawChart();

    // Check stop criteria
    if (activeCount === GRID_SIZE * GRID_SIZE) {
        // Tipping point cascade completed
        toggleSimulation(false);
        lblState.textContent = "Resilient";
        lblState.className = "sm-val status-text completed";
        sounds.playSuccess();
    } else if (activeCount === 0) {
        // Extinction
        toggleSimulation(false);
        lblState.textContent = "Extinguished";
        lblState.className = "sm-val status-text idle";
        sounds.playAlert();
    }
}

// Toggle play/pause
function toggleSimulation(forceState) {
    const targetState = typeof forceState === 'boolean' ? forceState : !isRunning;
    
    if (targetState) {
        const activeCount = houses.filter(h => h.active).length;
        if (activeCount === 0) {
            // Spark a random node to initiate the cycle if none active
            const randIndex = Math.floor(Math.random() * houses.length);
            houses[randIndex].active = true;
            houses[randIndex].pulseScale = 2.0;
            spawnBeamSignals(houses[randIndex]);
            sounds.playSpark();
        }
        
        isRunning = true;
        startBtn.textContent = "Pause Cascade";
        startBtn.className = "btn-danger";
        lblState.textContent = "Spreading";
        lblState.className = "sm-val status-text running";
        
        simInterval = setInterval(simulateStep, 350);
        sounds.playClick();
    } else {
        isRunning = false;
        startBtn.textContent = "Start Cascade";
        startBtn.className = "btn-primary";
        lblState.textContent = "Paused";
        lblState.className = "sm-val status-text idle";
        
        clearInterval(simInterval);
        sounds.playClick();
    }
}

// Clear grid back to idle
function resetSimulation() {
    toggleSimulation(false);
    setupGrid();
    simHistory = [0];
    particleSignals = [];
    
    updateSimMetrics();
    drawGrid();
    drawChart();
    
    lblState.textContent = "Idle";
    lblState.className = "sm-val status-text idle";
    sounds.playPop();
}

// Synchronize labels
function updateSimMetrics() {
    const activeCount = houses.filter(h => h.active).length;
    lblActive.textContent = activeCount;
    
    // Update top header resilience index dynamically based on contagion sandbox
    const resilienceRating = document.querySelector('#stat-contagion-index .stat-num');
    if (resilienceRating) {
        const pct = 70 + (activeCount * 0.3); // base 70% + additions
        resilienceRating.textContent = `${pct.toFixed(1)}%`;
    }
}

// Main rendering loops for canvas particle pulses
function renderLoop() {
    // Animate moving line signal beams
    particleSignals.forEach(p => {
        p.progress += 0.08;
    });
    particleSignals = particleSignals.filter(p => p.progress < 1);

    // Decay visual pulse scaling
    houses.forEach(h => {
        if (h.pulseScale > 1) {
            h.pulseScale -= 0.05;
        }
    });

    drawGrid();
    requestAnimationFrame(renderLoop);
}

// Draw the neighborhood grid
function drawGrid() {
    if (!gridCtx) return;
    
    const width = gridCanvas.width / (window.devicePixelRatio || 1);
    const height = gridCanvas.height / (window.devicePixelRatio || 1);
    
    gridCtx.clearRect(0, 0, width, height);

    const cellW = width / GRID_SIZE;
    const cellH = height / GRID_SIZE;

    // 1. Draw Cells (Houses)
    houses.forEach(house => {
        const x = house.col * cellW;
        const y = house.row * cellH;
        
        const padX = cellW * 0.15;
        const padY = cellH * 0.15;
        const innerW = cellW - (padX * 2);
        const innerH = cellH - (padY * 2);

        gridCtx.save();
        
        if (house.active) {
            // Neon glow backing
            const centerCX = x + cellW/2;
            const centerCY = y + cellH/2;
            const rad = innerW * house.pulseScale;
            
            const glowGrd = gridCtx.createRadialGradient(centerCX, centerCY, 2, centerCX, centerCY, rad);
            glowGrd.addColorStop(0, 'rgba(245, 158, 11, 0.4)');
            glowGrd.addColorStop(1, 'rgba(245, 158, 11, 0)');
            gridCtx.fillStyle = glowGrd;
            gridCtx.beginPath();
            gridCtx.arc(centerCX, centerCY, rad, 0, Math.PI*2);
            gridCtx.fill();

            // House card style (glowing border)
            gridCtx.fillStyle = 'rgba(245, 158, 11, 0.15)';
            gridCtx.strokeStyle = 'var(--accent)';
            gridCtx.lineWidth = 2;
            gridCtx.shadowColor = 'var(--accent-glow)';
            gridCtx.shadowBlur = 8;
        } else {
            // Inactive style (dark slate)
            gridCtx.fillStyle = 'rgba(255, 255, 255, 0.02)';
            gridCtx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
            gridCtx.lineWidth = 1;
        }

        // Draw styled square node
        drawRoundedRect(gridCtx, x + padX, y + padY, innerW, innerH, 6);
        gridCtx.fill();
        gridCtx.stroke();
        gridCtx.restore();

        // Draw miniature house icon inside active squares
        if (house.active) {
            gridCtx.save();
            gridCtx.fillStyle = '#ffffff';
            gridCtx.beginPath();
            // simple home poly
            const midX = x + cellW/2;
            const midY = y + cellH/2;
            gridCtx.moveTo(midX, midY - 6);
            gridCtx.lineTo(midX - 7, midY + 1);
            gridCtx.lineTo(midX - 4, midY + 1);
            gridCtx.lineTo(midX - 4, midY + 7);
            gridCtx.lineTo(midX + 4, midY + 7);
            gridCtx.lineTo(midX + 4, midY + 1);
            gridCtx.lineTo(midX + 7, midY + 1);
            gridCtx.closePath();
            gridCtx.fill();
            gridCtx.restore();
        }
    });

    // 2. Draw flying signal beams
    particleSignals.forEach(p => {
        const sx = p.sx * cellW + cellW/2;
        const sy = p.sy * cellH + cellH/2;
        const tx = p.tx * cellW + cellW/2;
        const ty = p.ty * cellH + cellH/2;

        const cx = sx + (tx - sx) * p.progress;
        const cy = sy + (ty - sy) * p.progress;

        gridCtx.save();
        
        // Draw path line behind pulse
        gridCtx.strokeStyle = 'rgba(245, 158, 11, 0.1)';
        gridCtx.lineWidth = 1.5;
        gridCtx.beginPath();
        gridCtx.moveTo(sx, sy);
        gridCtx.lineTo(tx, ty);
        gridCtx.stroke();

        // Draw glowing particle pulse head
        gridCtx.fillStyle = 'var(--accent)';
        gridCtx.shadowColor = 'var(--accent)';
        gridCtx.shadowBlur = 6;
        gridCtx.beginPath();
        gridCtx.arc(cx, cy, 3.5, 0, Math.PI * 2);
        gridCtx.fill();

        gridCtx.restore();
    });
}

// Drawing helper
function drawRoundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height - radius);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
}

// Draw the real-time line chart of active count
function drawChart() {
    if (!chartCtx) return;
    
    const width = chartCanvas.width / (window.devicePixelRatio || 1);
    const height = chartCanvas.height / (window.devicePixelRatio || 1);

    chartCtx.clearRect(0, 0, width, height);

    // Padding settings
    const padL = 30;
    const padR = 15;
    const padT = 15;
    const padB = 20;

    const chartW = width - padL - padR;
    const chartH = height - padT - padB;

    // Draw Grid Lines (y intervals)
    chartCtx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    chartCtx.lineWidth = 1;
    
    const gridSteps = 4;
    for (let i = 0; i <= gridSteps; i++) {
        const val = i * (100 / gridSteps);
        const y = padT + chartH - (i * (chartH / gridSteps));
        
        chartCtx.beginPath();
        chartCtx.moveTo(padL, y);
        chartCtx.lineTo(padL + chartW, y);
        chartCtx.stroke();

        // Labels
        chartCtx.fillStyle = 'var(--text-muted)';
        chartCtx.font = '8px var(--font-family-header)';
        chartCtx.textAlign = 'right';
        chartCtx.fillText(`${val}%`, padL - 6, y + 3);
    }

    if (simHistory.length === 0) return;

    // Calculate chart line points
    const points = simHistory.map((val, idx) => {
        const length = Math.max(simHistory.length - 1, 1);
        const x = padL + (idx * (chartW / 49)); // fixed 50 steps scale width
        const pct = val / (GRID_SIZE * GRID_SIZE); // out of 100
        const y = padT + chartH - (pct * chartH);
        return { x, y };
    });

    // Draw Gradient Area under Line
    if (points.length > 1) {
        chartCtx.save();
        const areaGrd = chartCtx.createLinearGradient(0, padT, 0, padT + chartH);
        areaGrd.addColorStop(0, 'rgba(245, 158, 11, 0.15)');
        areaGrd.addColorStop(1, 'rgba(245, 158, 11, 0)');
        
        chartCtx.fillStyle = areaGrd;
        chartCtx.beginPath();
        chartCtx.moveTo(points[0].x, padT + chartH);
        points.forEach(p => chartCtx.lineTo(p.x, p.y));
        chartCtx.lineTo(points[points.length - 1].x, padT + chartH);
        chartCtx.closePath();
        chartCtx.fill();
        chartCtx.restore();
    }

    // Draw Line
    chartCtx.save();
    chartCtx.strokeStyle = 'var(--accent)';
    chartCtx.lineWidth = 2.5;
    chartCtx.shadowColor = 'var(--accent-glow)';
    chartCtx.shadowBlur = 6;
    
    chartCtx.beginPath();
    points.forEach((p, idx) => {
        if (idx === 0) chartCtx.moveTo(p.x, p.y);
        else chartCtx.lineTo(p.x, p.y);
    });
    chartCtx.stroke();
    chartCtx.restore();

    // Bottom timeline label
    chartCtx.fillStyle = 'var(--text-muted)';
    chartCtx.font = '8px var(--font-family-body)';
    chartCtx.textAlign = 'center';
    chartCtx.fillText('Simulation Progression Over Time', padL + chartW/2, height - 4);
}
