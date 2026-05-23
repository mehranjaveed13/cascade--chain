/* ==========================================================================
   RelayChain Core Controller & Sound Synthesizer
   Coordinates tab views, provides a global notification toast manager,
   and implements a Web Audio API synthesizer for custom sound effects.
   ========================================================================== */

// Shared Mutual Aid Database State (Mock data)
export const initialCascades = [
    {
        id: "cascade-food-rescue",
        title: "Metro Surplus Food Cascade",
        category: "food",
        desc: "Redistributing surplus bakery and fresh produce from supermarkets to shelters.",
        impactNum: "450 meals/wk",
        stepsCount: 4,
        nodes: [
            { id: "node-f1", label: "Supermarket Surplus", desc: "Altruistic donor providing surplus bread, dairy, and veggies.", status: "completed", type: "offer", role: "Donor", assignee: "Metro Grocers" },
            { id: "node-f2", label: "Needs Cargo Driver", desc: "Volunteer needed to transport crates from grocery to kitchen.", status: "pending", type: "need", role: "Driver", assignee: null },
            { id: "node-f3", label: "Community Kitchen", desc: "Prepares raw ingredients into hot nutritious meals.", status: "locked", type: "need", role: "Kitchen Space", assignee: "Hope Sanctuary" },
            { id: "node-f4", label: "Delivery to Seniors", desc: "Fills the last mile, taking meals to homebound elderly.", status: "locked", type: "need", role: "Delivery Team", assignee: null }
        ],
        links: [
            { from: "node-f1", to: "node-f2" },
            { from: "node-f2", to: "node-f3" },
            { from: "node-f3", to: "node-f4" }
        ]
    },
    {
        id: "cascade-crisis-power",
        title: "Emergency Power Relay",
        category: "emergency",
        desc: "Providing power backup to households with critical medical equipment during outages.",
        impactNum: "8 families safe",
        stepsCount: 4,
        nodes: [
            { id: "node-p1", label: "Backup Generators", desc: "Donor has 3 portable gas generators to lend.", status: "completed", type: "offer", role: "Generator Donor", assignee: "Tech Rentals Ltd" },
            { id: "node-p2", label: "Need Gas Refills", desc: "Gas cans and fuel funding to keep generators running.", status: "completed", type: "need", role: "Fuel Sponsor", assignee: "Sarah & Friends" },
            { id: "node-p3", label: "Needs Transport", desc: "Requires vehicle to haul heavy generators and fuel cans.", status: "pending", type: "need", role: "Heavy Transport", assignee: null },
            { id: "node-p4", label: "Vulnerable Families", desc: "Receives generator to power medical oxygen and dialysis.", status: "locked", type: "need", role: "Patient Recipient", assignee: "Local Clinic Referrals" }
        ],
        links: [
            { from: "node-p1", to: "node-p3" },
            { from: "node-p2", to: "node-p3" },
            { from: "node-p3", to: "node-p4" }
        ]
    },
    {
        id: "cascade-digital-relay",
        title: "Tech Recycling & Coding Spark",
        category: "community",
        desc: "Refurbishing corporate laptops to empower low-income youth with digital literacy.",
        impactNum: "25 youth certified",
        stepsCount: 3,
        nodes: [
            { id: "node-d1", label: "Corporate Laptops", desc: "Firm donating 15 outdated but functional ThinkPads.", status: "completed", type: "offer", role: "Laptop Donor", assignee: "Apex Corp" },
            { id: "node-d2", label: "Needs Technicians", desc: "Tech volunteers to wipe drives, install Linux, and test batteries.", status: "pending", type: "need", role: "Refurbish Team", assignee: null },
            { id: "node-d3", label: "Coding Workshop", desc: "Host a free 6-week programming boot camp for kids.", status: "locked", type: "need", role: "Instructor", assignee: "Youth Center" }
        ],
        links: [
            { from: "node-d1", to: "node-d2" },
            { from: "node-d2", to: "node-d3" }
        ]
    }
];

// Audio System State
let audioCtx = null;

// Initialize Web Audio API on click
function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

// Custom Synth Sound Effects
export const sounds = {
    playClick: () => {
        initAudio();
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(600, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.05);
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
        
        osc.start();
        osc.stop(audioCtx.currentTime + 0.06);
    },

    playPop: () => {
        initAudio();
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(400, audioCtx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.08);
        
        osc.start();
        osc.stop(audioCtx.currentTime + 0.09);
    },

    playSuccess: () => {
        initAudio();
        if (!audioCtx) return;
        const t = audioCtx.currentTime;
        const playTone = (freq, start, duration) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, start);
            gain.gain.setValueAtTime(0.12, start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
            osc.start(start);
            osc.stop(start + duration);
        };
        // Play an arpeggiated C major triad (C4, E4, G4, C5) triggering a chain completion
        playTone(261.63, t, 0.2);       // C4
        playTone(329.63, t + 0.08, 0.25); // E4
        playTone(392.00, t + 0.16, 0.3);  // G4
        playTone(523.25, t + 0.24, 0.45); // C5
    },

    playAlert: () => {
        initAudio();
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, audioCtx.currentTime);
        osc.frequency.setValueAtTime(180, audioCtx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
        
        osc.start();
        osc.stop(audioCtx.currentTime + 0.21);
    },

    playSpark: () => {
        initAudio();
        if (!audioCtx) return;
        // White noise node for spark effect
        const bufferSize = audioCtx.sampleRate * 0.15;
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = audioCtx.createBufferSource();
        noise.buffer = buffer;

        const filter = audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(800, audioCtx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(4000, audioCtx.currentTime + 0.15);

        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.18, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(audioCtx.destination);

        noise.start();
        noise.stop(audioCtx.currentTime + 0.16);
    },

    playTick: () => {
        initAudio();
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1000, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.01);
        
        osc.start();
        osc.stop(audioCtx.currentTime + 0.02);
    }
};

// Global Toast Notification Manager
export function showToast(title, body, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    toast.innerHTML = `
        <div class="toast-header ${type}">
            <span>${title}</span>
            <span style="font-size: 1.2rem; line-height: 0.8; opacity: 0.6">&times;</span>
        </div>
        <div class="toast-body">${body}</div>
    `;

    // Click to dismiss
    toast.addEventListener('click', () => {
        toast.classList.add('fade-out');
        setTimeout(() => toast.remove(), 300);
    });

    container.appendChild(toast);

    // Auto-remove after 4.5 seconds
    setTimeout(() => {
        if (toast.parentNode) {
            toast.classList.add('fade-out');
            setTimeout(() => toast.remove(), 300);
        }
    }, 4500);

    // Audio Cue matching the notification type
    if (type === 'success') {
        sounds.playSuccess();
    } else if (type === 'alert') {
        sounds.playAlert();
    } else {
        sounds.playPop();
    }
}

// App Tab Controller Initialization
document.addEventListener('DOMContentLoaded', () => {
    const tabs = document.querySelectorAll('.nav-tab');
    const panes = document.querySelectorAll('.tab-pane');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetTab = tab.getAttribute('data-tab');

            // Toggle Tab Buttons
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            // Toggle Pane Views
            panes.forEach(pane => {
                if (pane.id === targetTab) {
                    pane.classList.add('active');
                } else {
                    pane.classList.remove('active');
                }
            });

            // Spark click sound
            sounds.playClick();

            // Resize canvases if changing to contagion tab
            if (targetTab === 'tab-contagion') {
                window.dispatchEvent(new Event('resize-sandbox-canvas'));
            }
        });
    });

    // Touch/Click listener to prime AudioContext on first interaction
    const primeAudio = () => {
        initAudio();
        document.removeEventListener('click', primeAudio);
        document.removeEventListener('touchstart', primeAudio);
    };
    document.addEventListener('click', primeAudio);
    document.addEventListener('touchstart', primeAudio);

    // Global Statistics Initializer
    updateGlobalMetrics();
});

// Update the statistics in the top-bar
export function updateGlobalMetrics() {
    const storage = localStorage.getItem('relaychain_cascades');
    const cascades = storage ? JSON.parse(storage) : initialCascades;

    let totalCompletedChains = 124; // starting baseline
    let totalImpacts = 1842;        // starting baseline

    // Count fully completed chains from our DB
    cascades.forEach(c => {
        const lastNode = c.nodes[c.nodes.length - 1];
        if (lastNode.status === 'completed') {
            totalCompletedChains++;
        }
        // Count all completed nodes as individual community impacts
        const completedNodes = c.nodes.filter(n => n.status === 'completed').length;
        totalImpacts += completedNodes * 3; // weight multiplier for simulated outreach
    });

    const chainCountEl = document.querySelector('#stat-chains-completed .stat-num');
    const impactCountEl = document.querySelector('#stat-lives-impacted .stat-num');
    
    if (chainCountEl) chainCountEl.textContent = totalCompletedChains.toLocaleString();
    if (impactCountEl) impactCountEl.textContent = totalImpacts.toLocaleString();
}
