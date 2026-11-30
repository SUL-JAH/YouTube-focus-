// ==UserScript==
// @name         YouTube Power Player & Focus Suite
// @namespace    https://github.com
// @version      1.0.0
// @description  Granular playback speed (up to 4x), 300% audio volume boost, 1-click HD frame screenshots, and distraction-free Zen Mode for YouTube.
// @author       Sulayman Jahangir
// @match        https://www.youtube.com*
// @grant        GM_addStyle
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';

    let audioCtx = null;
    let gainNode = null;
    let connectedVideo = null;
    let currentGain = 1.0;
    let zenMode = false;

    GM_addStyle(`
        #sj-yt-bar {
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
            padding: 8px 12px;
            margin: 10px 0;
            background: rgba(255, 255, 255, 0.08);
            border: 1px solid rgba(255, 255, 255, 0.14);
            border-radius: 12px;
            font-family: "YouTube Sans", Roboto, Arial, sans-serif;
            font-size: 13px;
            color: var(--yt-spec-text-primary, #fff);
        }
        html:not([dark]) #sj-yt-bar {
            background: rgba(0, 0, 0, 0.05);
            border-color: rgba(0, 0, 0, 0.12);
            color: #0f0f0f;
        }
        .sj-yt-btn {
            background: rgba(128, 128, 128, 0.18);
            border: none;
            color: inherit;
            padding: 5px 10px;
            border-radius: 8px;
            cursor: pointer;
            font-weight: 500;
            font-size: 12px;
            transition: background 0.15s ease;
        }
        .sj-yt-btn:hover {
            background: rgba(128, 128, 128, 0.32);
        }
        .sj-yt-btn.active {
            background: #ff0033;
            color: #ffffff;
        }
        .sj-yt-divider {
            width: 1px;
            height: 18px;
            background: rgba(128, 128, 128, 0.3);
            margin: 0 2px;
        }
        /* Zen Mode rules */
        body.sj-zen-active #secondary,
        body.sj-zen-active #comments,
        body.sj-zen-active ytd-rich-section-renderer,
        body.sj-zen-active ytd-reel-shelf-renderer {
            display: none !important;
        }
        body.sj-zen-active #primary {
            max-width: 1100px !important;
            margin: 0 auto !important;
        }
        #sj-yt-hud {
            position: fixed;
            top: 80px;
            right: 24px;
            background: rgba(15, 15, 15, 0.9);
            color: #fff;
            padding: 8px 14px;
            border-radius: 8px;
            font-size: 13px;
            font-weight: 600;
            z-index: 99999;
            pointer-events: none;
            border-left: 3px solid #ff0033;
        }
    `);

    function showHud(text) {
        const old = document.getElementById('sj-yt-hud');
        if (old) old.remove();
        const hud = document.createElement('div');
        hud.id = 'sj-yt-hud';
        hud.textContent = text;
        document.body.appendChild(hud);
        setTimeout(() => hud.remove(), 1600);
    }

    function getVideo() {
        return document.querySelector('video.html5-main-video');
    }

    function setSpeed(rate) {
        const video = getVideo();
        if (!video) return;
        const clamped = Math.min(4.0, Math.max(0.25, Number(rate.toFixed(2))));
        video.playbackRate = clamped;
        const label = document.getElementById('sj-speed-val');
        if (label) label.textContent = `${clamped}x`;
        showHud(`⚡ Speed: ${clamped}x`);
    }

    function setVolumeBoost(multiplier) {
        const video = getVideo();
        if (!video) return;

        if (!audioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioContext();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        if (connectedVideo !== video) {
            const source = audioCtx.createMediaElementSource(video);
            gainNode = audioCtx.createGain();
            source.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            connectedVideo = video;
        }

        currentGain = Math.min(3.0, Math.max(1.0, multiplier));
        gainNode.gain.value = currentGain;
        const label = document.getElementById('sj-vol-val');
        if (label) label.textContent = `${Math.round(currentGain * 100)}%`;
        showHud(`🔊 Volume Boost: ${Math.round(currentGain * 100)}%`);
    }

    function takeScreenshot() {
        const video = getVideo();
        if (!video || !video.videoWidth) return;

        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        const link = document.createElement('a');
        const timestamp = Math.floor(video.currentTime);
        link.download = `youtube-frame-${timestamp}s.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        showHud(`📸 Saved ${canvas.width}x${canvas.height} frame!`);
    }

    function toggleZenMode() {
        zenMode = !zenMode;
        document.body.classList.toggle('sj-zen-active', zenMode);
        const btn = document.getElementById('sj-zen-btn');
        if (btn) btn.classList.toggle('active', zenMode);
        showHud(zenMode ? '🧘 Zen Mode: ON' : '🧘 Zen Mode: OFF');
    }

    function injectControlBar() {
        if (!window.location.pathname.startsWith('/watch')) return;
        if (document.getElementById('sj-yt-bar')) return;

        const target = document.querySelector('#above-the-fold #title') || document.querySelector('#below');
        if (!target) return;

        const bar = document.createElement('div');
        bar.id = 'sj-yt-bar';
        bar.innerHTML = `
            <span>⚡ Speed: <strong id="sj-speed-val">1x</strong></span>
            <button class="sj-yt-btn" id="sj-spd-down">-0.25x</button>
            <button class="sj-yt-btn" id="sj-spd-reset">1x</button>
            <button class="sj-yt-btn" id="sj-spd-up">+0.25x</button>
            <button class="sj-yt-btn" id="sj-spd-2x">2x</button>
            <button class="sj-yt-btn" id="sj-spd-3x">3x</button>
            <div class="sj-yt-divider"></div>
            <span>🔊 Boost: <strong id="sj-vol-val">100%</strong></span>
            <button class="sj-yt-btn" id="sj-vol-100">100%</button>
            <button class="sj-yt-btn" id="sj-vol-200">200%</button>
            <button class="sj-yt-btn" id="sj-vol-300">300%</button>
            <div class="sj-yt-divider"></div>
            <button class="sj-yt-btn" id="sj-snap-btn">📸 Screenshot</button>
            <button class="sj-yt-btn ${zenMode ? 'active' : ''}" id="sj-zen-btn">🧘 Zen Mode</button>
        `;

        target.parentNode.insertBefore(bar, target.nextSibling);

        document.getElementById('sj-spd-down').onclick = () => setSpeed((getVideo()?.playbackRate || 1) - 0.25);
        document.getElementById('sj-spd-reset').onclick = () => setSpeed(1.0);
        document.getElementById('sj-spd-up').onclick = () => setSpeed((getVideo()?.playbackRate || 1) + 0.25);
        document.getElementById('sj-spd-2x').onclick = () => setSpeed(2.0);
        document.getElementById('sj-spd-3x').onclick = () => setSpeed(3.0);

        document.getElementById('sj-vol-100').onclick = () => setVolumeBoost(1.0);
        document.getElementById('sj-vol-200').onclick = () => setVolumeBoost(2.0);
        document.getElementById('sj-vol-300').onclick = () => setVolumeBoost(3.0);

        document.getElementById('sj-snap-btn').onclick = takeScreenshot;
        document.getElementById('sj-zen-btn').onclick = toggleZenMode;
    }

    // Keyboard shortcuts (ignored when typing in search or comment boxes)
    document.addEventListener('keydown', (e) => {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;

        if (e.key === '[') setSpeed((getVideo()?.playbackRate || 1) - 0.25);
        if (e.key === ']') setSpeed((getVideo()?.playbackRate || 1) + 0.25);
        if (e.key === '\\') setSpeed(1.0);
        if (e.altKey && e.key.toLowerCase() === 'z') toggleZenMode();
        if (e.altKey && e.key.toLowerCase() === 's') takeScreenshot();
    });

    // Handle YouTube's SPA navigation
    window.addEventListener('yt-navigate-finish', () => setTimeout(injectControlBar, 500));
    const observer = new MutationObserver(injectControlBar);
    observer.observe(document.body, { childList: true, subtree: true });
})();
