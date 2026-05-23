/* ==========================================================================
   RelayChain Spark Generator Matcher
   Takes user inputs (offers/needs) and synthesizes a custom cascading 
   chain reaction that addresses community goals. Renders real-time SVG flows.
   ========================================================================== */

import { getCascades, saveCascades, initBoard } from './chain-board.js';
import { showToast, sounds } from '../app.js';

let generatedChain = null; // Temp holder for active match

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('spark-form');
    if (!form) return;

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        handleGenerateMatch();
    });

    const publishBtn = document.getElementById('btn-submit-spark-db');
    if (publishBtn) {
        publishBtn.addEventListener('click', handlePublishChain);
    }
});

// Algorithmic generator creating community paths based on user input
function handleGenerateMatch() {
    sounds.playSpark();

    const type = document.querySelector('input[name="sparkType"]:checked').value;
    const category = document.getElementById('spark-category').value;
    const title = document.getElementById('spark-title').value.trim();
    const details = document.getElementById('spark-details').value.trim();

    if (!title || !details) {
        showToast("Error", "Please fill in all the fields.", "danger");
        return;
    }

    // Build mock chain reaction nodes based on input logic
    const chainId = `cascade-user-${Date.now()}`;
    let nodes = [];
    let links = [];
    let impactNum = "";
    let flowTitle = "";

    // Algorithmic generator template selector
    if (type === 'offer') {
        flowTitle = `Spark: ${title} Cascade`;
        if (category === 'food') {
            nodes = [
                { id: "n1", label: title, desc: details, status: "completed", type: "offer", role: "Donor", assignee: "You (Donor)" },
                { id: "n2", label: "Need Volunteer Driver", desc: "Require a local driver to transport items to distribution.", status: "pending", type: "need", role: "Driver", assignee: null },
                { id: "n3", label: "Kitchen Packing Room", desc: "Sort food into individual portions.", status: "locked", type: "need", role: "Sorter", assignee: null },
                { id: "n4", label: "Shelter Distribution", desc: "Meals distributed to families in crisis.", status: "locked", type: "need", role: "Distributor", assignee: "Shelter Network" }
            ];
            impactNum = "60 families fed";
        } else if (category === 'logistics') {
            nodes = [
                { id: "n1", label: title, desc: details, status: "completed", type: "offer", role: "Transport", assignee: "You (Driver)" },
                { id: "n2", label: "Surplus Food Supply", desc: "Pickup from community farm.", status: "completed", type: "offer", role: "Farmer", assignee: "Green Valley Farm" },
                { id: "n3", label: "Need Cold Storage Space", desc: "Temporary fridge space needed during sorting.", status: "pending", type: "need", role: "Storage", assignee: null },
                { id: "n4", label: "Underprivileged Families", desc: "Receives fresh organic crop donations.", status: "locked", type: "need", role: "Recipient", assignee: "Mutual Aid Table" }
            ];
            impactNum = "120 kg food salvaged";
        } else if (category === 'equipment') {
            nodes = [
                { id: "n1", label: title, desc: details, status: "completed", type: "offer", role: "Tech Resource", assignee: "You" },
                { id: "n2", label: "Need Tech Refurbisher", desc: "IT volunteer needed to inspect, wipe, and configure software.", status: "pending", type: "need", role: "Refurbisher", assignee: null },
                { id: "n3", label: "Youth Study Center", desc: "Provides access to job portals and online coding lectures.", status: "locked", type: "need", role: "Facilitator", assignee: "Community Library" }
            ];
            impactNum = "15 kids learning to code";
        } else { // education
            nodes = [
                { id: "n1", label: title, desc: details, status: "completed", type: "offer", role: "Tutor", assignee: "You (Instructor)" },
                { id: "n2", label: "Study Room Needed", desc: "A safe local room or online group subscription to host tutoring sessions.", status: "pending", type: "need", role: "Room Host", assignee: null },
                { id: "n3", label: "Needs School Notebooks", desc: "Donated writing pads and pencils for attending students.", status: "locked", type: "need", role: "Supply Donor", assignee: null },
                { id: "n4", label: "Underprivileged Students", desc: "10 kids failing math get 6-weeks of remedial tutoring.", status: "locked", type: "need", role: "Student Recipient", assignee: "City School District" }
            ];
            impactNum = "10 students passing course";
        }
    } else { // need
        flowTitle = `Fulfillment: ${title} Chain`;
        if (category === 'food') {
            nodes = [
                { id: "n1", label: "Local Farm Surplus", desc: "Unsold organic veggies available.", status: "completed", type: "offer", role: "Farm Donor", assignee: "AgriCorp Group" },
                { id: "n2", label: "Needs Cargo Vehicle", desc: "Truck required to transport crop bulk.", status: "pending", type: "need", role: "Truck Driver", assignee: null },
                { id: "n3", label: title, desc: details, status: "locked", type: "need", role: "Recipient", assignee: "You (Recipient)" }
            ];
            impactNum = "30 families supported";
        } else if (category === 'logistics') {
            nodes = [
                { id: "n1", label: "Wheelchairs & Crutches", desc: "Inventory of returned medical gear available.", status: "completed", type: "offer", role: "Medical Aid", assignee: "Red Cross Chapter" },
                { id: "n2", label: title, desc: details, status: "pending", type: "need", role: "Logistics Lead", assignee: "You" },
                { id: "n3", label: "Disabled Seniors", desc: "Receives customized medical mobility tools.", status: "locked", type: "need", role: "Patient Recipient", assignee: "Senior Living Care" }
            ];
            impactNum = "8 elders mobile";
        } else if (category === 'equipment') {
            nodes = [
                { id: "n1", label: "Corporate Tech Liquidation", desc: "10 office computers ready to donate.", status: "completed", type: "offer", role: "Corporate Donor", assignee: "Fintech Partners" },
                { id: "n2", label: "Needs Sysadmin Repairer", desc: "Volunteer to wipe disks and configure Linux desktops.", status: "pending", type: "need", role: "Wipe Volunteer", assignee: null },
                { id: "n3", label: title, desc: details, status: "locked", type: "need", role: "School Recipient", assignee: "You" }
            ];
            impactNum = "10 computer stations online";
        } else { // education
            nodes = [
                { id: "n1", label: "Retired Science Teacher", desc: "Volunteer eager to run workshops.", status: "completed", type: "offer", role: "Instructor", assignee: "Dr. Dave" },
                { id: "n2", label: "Lab Equipment Donor", desc: "Provides microscopes, slides, and safety glasses.", status: "pending", type: "need", role: "Equip Donor", assignee: null },
                { id: "n3", label: title, desc: details, status: "locked", type: "need", role: "Host Venue", assignee: "You" },
                { id: "n4", label: "Youth STEM Camp", desc: "Kids get hands-on biology experiments.", status: "locked", type: "need", role: "Student Target", assignee: "Local Neighborhood Youth" }
            ];
            impactNum = "25 children inspired";
        }
    }

    // Set up links based on linear sequence
    for (let i = 0; i < nodes.length - 1; i++) {
        links.push({ from: nodes[i].id, to: nodes[i + 1].id });
    }

    generatedChain = {
        id: chainId,
        title: flowTitle,
        category: category,
        desc: details,
        impactNum: impactNum,
        stepsCount: nodes.length,
        nodes: nodes,
        links: links
    };

    // Render flow visualization
    renderMatchFlowSvg(generatedChain);

    // Update impact cards
    document.getElementById('impact-steps').textContent = nodes.length;
    document.getElementById('impact-people').textContent = Math.floor(Math.random() * 20) + 15;
    document.getElementById('impact-resilience').textContent = `+${(nodes.length * 0.35).toFixed(2)}%`;
    
    document.getElementById('match-status-text').innerHTML = `<strong>Status:</strong> Valid mutual aid cascade mapped! You can now publish this active chain to the community board.`;
    document.getElementById('match-impact-summary').style.display = 'flex';
}

// Draw the dynamic match flow as an SVG
function renderMatchFlowSvg(chain) {
    const vizContainer = document.getElementById('match-flow-visualizer');
    if (!vizContainer) return;
    
    vizContainer.innerHTML = `<svg id="spark-generated-svg" class="flowcard-svg" style="height:100%; width:100%; min-height:220px;"></svg>`;
    
    const svg = document.getElementById('spark-generated-svg');
    const width = svg.clientWidth || 450;
    const height = svg.clientHeight || 220;
    const numNodes = chain.nodes.length;
    
    const paddingX = 50;
    const spacingX = (width - (paddingX * 2)) / (numNodes - 1);
    const centerY = height / 2;
    
    const nodeCoords = chain.nodes.map((node, i) => {
        return { id: node.id, x: paddingX + (i * spacingX), y: centerY };
    });

    // Draw lines
    chain.links.forEach(link => {
        const fromCoord = nodeCoords.find(c => c.id === link.from);
        const toCoord = nodeCoords.find(c => c.id === link.to);
        const fromNode = chain.nodes.find(n => n.id === link.from);
        const toNode = chain.nodes.find(n => n.id === link.to);

        if (!fromCoord || !toCoord) return;

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', `M ${fromCoord.x} ${fromCoord.y} L ${toCoord.x} ${toCoord.y}`);
        
        if (fromNode.status === 'completed' && toNode.status === 'completed') {
            path.setAttribute('class', 'flow-line active-solid');
        } else if (fromNode.status === 'completed' && toNode.status === 'pending') {
            path.setAttribute('class', 'flow-line pulse active-cyan');
            path.style.stroke = 'var(--secondary)';
        } else {
            path.setAttribute('class', 'flow-line inactive');
        }
        svg.appendChild(path);
    });

    // Draw circles and text labels
    chain.nodes.forEach((node, i) => {
        const coord = nodeCoords[i];
        const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');

        // Circle
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', coord.x);
        circle.setAttribute('cy', coord.y);
        circle.setAttribute('r', 18);
        circle.setAttribute('class', 'flow-node-circle');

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

        // Step number
        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', coord.x);
        text.setAttribute('y', coord.y + 4);
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('fill', '#ffffff');
        text.setAttribute('font-family', 'var(--font-family-header)');
        text.setAttribute('font-size', '10px');
        text.setAttribute('font-weight', 'bold');
        text.setAttribute('style', 'pointer-events: none;');
        text.textContent = i + 1;
        group.appendChild(text);

        // Under-text role label (staggered vertically so they don't overlap)
        const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        const offsetMultiplier = i % 2 === 0 ? 1 : -1;
        label.setAttribute('x', coord.x);
        label.setAttribute('y', coord.y + (offsetMultiplier * 36) + (offsetMultiplier === 1 ? 5 : -1));
        label.setAttribute('text-anchor', 'middle');
        label.setAttribute('fill', node.status === 'completed' ? 'var(--primary)' : node.status === 'pending' ? 'var(--accent)' : 'var(--text-muted)');
        label.setAttribute('font-family', 'var(--font-family-body)');
        label.setAttribute('font-size', '10px');
        label.setAttribute('font-weight', '600');
        label.textContent = node.role;
        group.appendChild(label);

        svg.appendChild(group);
    });
}

// Publish the generated chain to board and save to local storage
function handlePublishChain() {
    if (!generatedChain) return;

    const cascades = getCascades();
    cascades.unshift(generatedChain); // Prepend to the top of list
    saveCascades(cascades);

    showToast(
        "Chain Published!", 
        `"${generatedChain.title}" has been successfully added to the active cascades board.`, 
        "success"
    );

    // Re-initialize active cards rendering
    initBoard();

    // Reset Generator Screen
    generatedChain = null;
    document.getElementById('spark-form').reset();
    document.getElementById('match-impact-summary').style.display = 'none';
    document.getElementById('match-status-text').textContent = "Enter details and hit submit to view matching mutual-aid connections.";
    
    // Restore visualizer placeholder
    const vizContainer = document.getElementById('match-flow-visualizer');
    vizContainer.innerHTML = `
        <div class="flow-placeholder">
            <svg class="placeholder-icon"><use href="#icon-share"></use></svg>
            <p>Flowchart will appear here demonstrating how your resource sparks a chain reaction of relief.</p>
        </div>
    `;

    // Navigate to Active Cascades Tab to show work
    setTimeout(() => {
        const boardTab = document.querySelector('.nav-tab[data-tab="tab-board"]');
        if (boardTab) boardTab.click();
    }, 800);
}
