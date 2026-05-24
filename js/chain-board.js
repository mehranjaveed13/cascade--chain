/* ==========================================================================
   RelayChain Chain Board Controller
   Manages rendering of active mutual-aid projects, constructs interactive
   glowing SVG flowcharts, handles link claiming, and triggers visual/audio
   cascading effects (ripples, screen shakes, sound arpeggios).
   ========================================================================== */

import { initialCascades, showToast, sounds, updateGlobalMetrics } from '../app.js';

// Cache database in local storage
export function getCascades() {
    const data = localStorage.getItem('relaychain_cascades');
    if (!data) {
        localStorage.setItem('relaychain_cascades', JSON.stringify(initialCascades));
        return initialCascades;
    }
    return JSON.parse(data);
}

export function saveCascades(cascades) {
    localStorage.setItem('relaychain_cascades', JSON.stringify(cascades));
    updateGlobalMetrics();
}

document.addEventListener('DOMContentLoaded', () => {
    initBoard();
    
    // Set up category filters
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            const category = btn.getAttribute('data-filter');
            renderGrid(category);
            sounds.playClick();
        });
    });
});

export function initBoard() {
    renderGrid('all');
}

// Render the grid of cards
export function renderGrid(categoryFilter = 'all') {
    const gridContainer = document.getElementById('cascade-grid-container');
    if (!gridContainer) return;
    
    const cascades = getCascades();
    gridContainer.innerHTML = '';

    const filtered = cascades.filter(c => {
        if (categoryFilter === 'all') return true;
        return c.category === categoryFilter;
    });

    if (filtered.length === 0) {
        gridContainer.innerHTML = `
            <div class="glass-panel" style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
                <p style="color: var(--text-muted);">No active chain reactions found in this category.</p>
            </div>
        `;
        return;
    }

    filtered.forEach(cascade => {
        const card = createFlowCard(cascade);
        gridContainer.appendChild(card);
    });
}

// Create a card element for a project
function createFlowCard(cascade) {
    const card = document.createElement('div');
    card.className = `glass-panel flowcard`;
    card.id = `card-${cascade.id}`;

    // Check if the final node is completed
    const isFullyCompleted = cascade.nodes[cascade.nodes.length - 1].status === 'completed';
    if (isFullyCompleted) {
        card.style.border = '1px solid rgba(16, 185, 129, 0.4)';
        card.style.background = 'radial-gradient(circle at top right, rgba(16, 185, 129, 0.05) 0%, rgba(18, 25, 41, 0.8) 100%)';
    }

    // Identify current pending node needing fulfillment
    const pendingNode = cascade.nodes.find(n => n.status === 'pending');

    // Category badge HTML
    const categoryLabels = {
        food: 'Food Security',
        emergency: 'Emergency Relief',
        community: 'Digital & Education'
    };

    // Header HTML
    let headerHTML = `
        <span class="flowcard-badge ${cascade.category}">${categoryLabels[cascade.category] || cascade.category}</span>
        <h3>${cascade.title}</h3>
        <p class="flowcard-desc">${cascade.desc}</p>
    `;

    // SVG Flowchart Container
    const svgId = `svg-${cascade.id}`;
    const svgContainerHTML = `
        <div class="flowcard-viz-container">
            <svg id="${svgId}" class="flowcard-svg"></svg>
            <div id="tooltip-${cascade.id}" class="node-popup" style="display: none; position: absolute;"></div>
        </div>
    `;

    // Controls/Footer HTML
    let footerHTML = '';
    if (isFullyCompleted) {
        footerHTML = `
            <div class="flowcard-controls">
                <div class="flow-info-stat">
                    <span class="lbl">Impact Metric</span>
                    <span class="val" style="color: var(--primary); text-shadow: 0 0 5px var(--primary-glow);">${cascade.impactNum}</span>
                </div>
                <div style="display: flex; align-items: center; gap: 0.5rem;">
                    <div style="color: var(--primary); font-weight: 700; font-family: var(--font-family-header); font-size: 0.85rem; display: flex; align-items: center; gap: 0.25rem;">
                        <svg style="width:16px; height:16px;" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path></svg>
                        <span>REACTION COMPLETED</span>
                    </div>
                    <button class="btn-secondary delete-btn" data-cascade-id="${cascade.id}" style="padding: 0.4rem; border-color: rgba(239, 68, 68, 0.3); color: var(--danger);" title="Delete Cascade">
                        <svg style="width:14px; height:14px;" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                </div>
            </div>
        `;
    } else if (pendingNode) {
        footerHTML = `
            <div class="flowcard-controls">
                <div class="flow-info-stat">
                    <span class="lbl">Next Critical Need</span>
                    <span class="val" style="font-family: var(--font-family-body); font-size: 0.95rem; color: var(--accent);">${pendingNode.role}</span>
                </div>
                <div style="display: flex; align-items: center; gap: 0.5rem;">
                    <button class="btn-secondary delete-btn" data-cascade-id="${cascade.id}" style="padding: 0.4rem; border-color: rgba(239, 68, 68, 0.2); color: var(--text-muted);" title="Delete Cascade">
                        <svg style="width:14px; height:14px;" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                    <button class="btn-primary claim-btn" data-cascade-id="${cascade.id}" data-node-id="${pendingNode.id}">
                        <span>Claim Link</span>
                    </button>
                </div>
            </div>
        `;
    } else {
        footerHTML = `
            <div class="flowcard-controls">
                <div class="flow-info-stat">
                    <span class="lbl">Status</span>
                    <span class="val">Processing...</span>
                </div>
                <button class="btn-secondary delete-btn" data-cascade-id="${cascade.id}" style="padding: 0.4rem; border-color: rgba(239, 68, 68, 0.2); color: var(--text-muted);" title="Delete Cascade">
                    <svg style="width:14px; height:14px;" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
            </div>
        `;
    }

    card.innerHTML = headerHTML + svgContainerHTML + footerHTML;

    // Trigger SVG drawing after appending to document
    setTimeout(() => drawFlowChart(cascade, svgId), 10);

    // Bind Claim Button Event
    const claimBtn = card.querySelector('.claim-btn');
    if (claimBtn) {
        claimBtn.addEventListener('click', () => {
            handleClaimNode(cascade.id, pendingNode.id, card);
        });
    }

    // Bind Delete Button Event
    const deleteBtn = card.querySelector('.delete-btn');
    if (deleteBtn) {
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            handleDeleteCascade(cascade.id, card);
        });
    }

    return card;
}

// Function to draw the SVG nodes and connection lines
function drawFlowChart(cascade, svgId) {
    const svg = document.getElementById(svgId);
    if (!svg) return;
    
    // Clear existing contents
    svg.innerHTML = '';
    
    const svgWidth = svg.clientWidth || 380;
    const svgHeight = 160;
    const numNodes = cascade.nodes.length;
    
    // Calculate node coordinates horizontally
    const paddingX = 40;
    const spacingX = (svgWidth - (paddingX * 2)) / (numNodes - 1);
    const centerY = svgHeight / 2;
    
    const nodeCoords = cascade.nodes.map((node, index) => {
        return {
            id: node.id,
            x: paddingX + (index * spacingX),
            y: centerY
        };
    });

    // 1. Draw Connection Lines first (so they render behind circles)
    cascade.links.forEach(link => {
        const fromCoord = nodeCoords.find(c => c.id === link.from);
        const toCoord = nodeCoords.find(c => c.id === link.to);
        const fromNode = cascade.nodes.find(n => n.id === link.from);
        const toNode = cascade.nodes.find(n => n.id === link.to);

        if (!fromCoord || !toCoord) return;

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        const d = `M ${fromCoord.x} ${fromCoord.y} L ${toCoord.x} ${toCoord.y}`;
        path.setAttribute('d', d);
        
        // Define color states for connections
        if (fromNode.status === 'completed' && toNode.status === 'completed') {
            path.setAttribute('class', 'flow-line active-solid');
        } else if (fromNode.status === 'completed' && toNode.status === 'pending') {
            // Pulsing flow link to prompt next node
            path.setAttribute('class', `flow-line pulse active-cyan`);
            path.style.stroke = 'var(--secondary)';
        } else {
            path.setAttribute('class', 'flow-line inactive');
        }
        svg.appendChild(path);
    });

    // 2. Draw Nodes
    cascade.nodes.forEach((node, index) => {
        const coord = nodeCoords[index];
        const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        
        // Outer glowing ring for current interactive nodes
        if (node.status === 'pending') {
            const glowRing = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            glowRing.setAttribute('cx', coord.x);
            glowRing.setAttribute('cy', coord.y);
            glowRing.setAttribute('r', 20);
            glowRing.setAttribute('fill', 'none');
            glowRing.setAttribute('stroke', 'var(--accent)');
            glowRing.setAttribute('stroke-width', '2');
            glowRing.setAttribute('opacity', '0.8');
            
            // Add a scaling animation to make it pulse
            const animate = document.createElementNS('http://www.w3.org/2000/svg', 'animate');
            animate.setAttribute('attributeName', 'r');
            animate.setAttribute('values', '15;22;15');
            animate.setAttribute('dur', '2s');
            animate.setAttribute('repeatCount', 'indefinite');
            glowRing.appendChild(animate);
            group.appendChild(glowRing);
        }

        // Main node circle
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', coord.x);
        circle.setAttribute('cy', coord.y);
        circle.setAttribute('r', 15);
        circle.setAttribute('class', 'flow-node-circle');

        // Determine node styling based on status
        if (node.status === 'completed') {
            circle.setAttribute('fill', 'var(--primary)');
            circle.setAttribute('stroke', 'rgba(255,255,255,0.2)');
            circle.setAttribute('stroke-width', '2');
            circle.setAttribute('filter', 'drop-shadow(0 0 5px var(--primary-glow))');
        } else if (node.status === 'pending') {
            circle.setAttribute('fill', 'var(--accent)');
            circle.setAttribute('stroke', 'rgba(255,255,255,0.4)');
            circle.setAttribute('stroke-width', '2');
            circle.setAttribute('filter', 'drop-shadow(0 0 6px var(--accent-glow))');
        } else {
            circle.setAttribute('fill', '#1e293b');
            circle.setAttribute('stroke', 'rgba(255,255,255,0.05)');
            circle.setAttribute('stroke-width', '1.5');
        }

        group.appendChild(circle);

        // Simple step number inside circle
        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', coord.x);
        text.setAttribute('y', coord.y + 4); // vertically center
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('fill', '#ffffff');
        text.setAttribute('font-family', 'var(--font-family-header)');
        text.setAttribute('font-size', '10px');
        text.setAttribute('font-weight', 'bold');
        text.setAttribute('style', 'pointer-events: none;');
        text.textContent = index + 1;
        group.appendChild(text);

        // Tooltip handling
        group.addEventListener('mouseenter', (e) => {
            showNodeTooltip(cascade.id, node, coord.x, coord.y, svg.getBoundingClientRect());
        });

        group.addEventListener('mouseleave', () => {
            hideNodeTooltip(cascade.id);
        });

        svg.appendChild(group);
    });
}

// Display tooltip card details
function showNodeTooltip(cascadeId, node, x, y, svgRect) {
    const tooltip = document.getElementById(`tooltip-${cascadeId}`);
    if (!tooltip) return;

    const statusLabels = {
        completed: `<span class="node-popup-status" style="color: var(--primary)">Completed</span>`,
        pending: `<span class="node-popup-status" style="color: var(--accent); animation: pulseSlow 1.5s infinite">Pending Link</span>`,
        locked: `<span class="node-popup-status" style="color: var(--text-muted)">Locked</span>`
    };

    const assigneeInfo = node.assignee 
        ? `<div style="margin-top:0.25rem;"><strong>Assigned:</strong> ${node.assignee}</div>`
        : node.status === 'pending' ? `<div style="margin-top:0.25rem; color:var(--accent);"><strong>Wanted:</strong> ${node.role}</div>` : '';

    tooltip.innerHTML = `
        <div class="node-popup-title">${node.label}</div>
        <div class="node-popup-desc">${node.desc}</div>
        ${statusLabels[node.status]}
        ${assigneeInfo}
    `;

    // Position tooltip nicely relative to the node inside the relative container
    tooltip.style.display = 'block';
    tooltip.style.left = `${x - 100}px`;
    tooltip.style.top = `${y - 120}px`; // display above node
}

function hideNodeTooltip(cascadeId) {
    const tooltip = document.getElementById(`tooltip-${cascadeId}`);
    if (tooltip) tooltip.style.display = 'none';
}

// Fulfill/claim a role in the chain
function handleClaimNode(cascadeId, nodeId, cardElement) {
    // Generate a simple dialog prompt asking for their name
    const userName = prompt("Enter your name to claim this mutual-aid role and start the chain reaction:", "Volunteer");
    
    if (userName === null) return; // cancelled
    if (userName.trim() === '') {
        showToast("Error", "You must provide a name to claim the link.", "danger");
        return;
    }

    const cascades = getCascades();
    const cascade = cascades.find(c => c.id === cascadeId);
    if (!cascade) return;

    const nodeIndex = cascade.nodes.findIndex(n => n.id === nodeId);
    if (nodeIndex === -1) return;

    const node = cascade.nodes[nodeIndex];
    if (node.status !== 'pending') return;

    // Fulfill current node
    node.status = 'completed';
    node.assignee = userName.trim();

    // Trigger visual screen shake and ring ripple
    triggerCardCascadeFX(cascadeId, cardElement);

    // Fulfill subsequent cascades
    const nextNode = cascade.nodes[nodeIndex + 1];
    let isFullyCompleted = false;

    if (nextNode) {
        // Unlock next node
        nextNode.status = 'pending';
        showToast(
            "Cascade Triggered!", 
            `Thanks to ${node.assignee}, the need for "${nextNode.role}" is now unlocked!`, 
            "info"
        );
    } else {
        // No next node, the entire chain reaction is complete!
        isFullyCompleted = true;
        showToast(
            "Success! Chain Complete", 
            `"${cascade.title}" has been fully resolved! Impact: ${cascade.impactNum}`, 
            "success"
        );
    }

    // Save changes
    saveCascades(cascades);

    // Re-render
    setTimeout(() => {
        renderGrid(document.querySelector('.filter-btn.active').getAttribute('data-filter'));
    }, 400); // slight delay to enjoy the screen shake and rings before redraw
}

// Trigger CSS Screen Shake & Spark Sound effects
function triggerCardCascadeFX(cascadeId, cardElement) {
    sounds.playSpark();
    
    // Add screen shake class
    cardElement.style.transform = 'scale(0.98)';
    cardElement.style.boxShadow = '0 0 30px var(--primary-glow)';
    cardElement.style.transition = 'transform 0.1s, box-shadow 0.1s';
    
    // Add dynamic CSS keyframe-based shake
    cardElement.animate([
        { transform: 'translate(1px, 1px) rotate(0deg)' },
        { transform: 'translate(-1px, -2px) rotate(-1deg)' },
        { transform: 'translate(-3px, 0px) rotate(1deg)' },
        { transform: 'translate(0px, 2px) rotate(0deg)' },
        { transform: 'translate(1px, -1px) rotate(1deg)' },
        { transform: 'translate(-1px, 2px) rotate(-1deg)' },
        { transform: 'translate(0px, 0px) rotate(0deg)' },
    ], {
        duration: 200,
        iterations: 1
    });

    setTimeout(() => {
        cardElement.style.transform = '';
        cardElement.style.boxShadow = '';
        cardElement.style.transition = '';
    }, 300);
}

// Delete a cascade card and filter it out of localStorage
function handleDeleteCascade(cascadeId, cardElement) {
    if (!confirm("Are you sure you want to delete this cascade? This action cannot be undone.")) return;

    sounds.playAlert();
    
    // Animate removal
    cardElement.style.transition = "opacity 0.3s ease, transform 0.3s ease";
    cardElement.style.opacity = "0";
    cardElement.style.transform = "scale(0.9) translateY(10px)";

    setTimeout(() => {
        const cascades = getCascades();
        const updated = cascades.filter(c => c.id !== cascadeId);
        saveCascades(updated);
        
        // Re-render
        renderGrid(document.querySelector('.filter-btn.active').getAttribute('data-filter'));
        showToast("Cascade Deleted", "The mutual-aid project has been removed.", "info");
    }, 300);
}
