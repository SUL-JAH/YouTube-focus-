// ==UserScript==
// @name         YouTube Power Player & Focus Suite (iPad & Desktop)
// @namespace    https://github.com
// @version      1.1.0
// @description  Granular playback speed (up to 4x), 300% volume boost, screenshots, and Zen Mode for YouTube on iPad and Desktop.
// @author       Sulayman Jahangir
// @match        *://*://*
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

    const style = document.createElement('style');
    style.textContent = `
        #sj-yt-bar {
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
            padding: 10px 12px;
            margin: 8px 12px;
            background: rgba(30, 30, 34, 0.92);
            border: 1px solid rgba(255, 255, 255, 0.16);
            border-radius: 12px;
            font-family: -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
            font-size: 13px;
            color: #ffffff;
            z-index: 9999;
            position: relative;
        }
        .sj-yt-btn {
            background: rgba(255, 255, 255, 0.14);
            border: none;
            color: #ffffff;
            padding: 7px 11px;
            border-radius: 8px;
            cursor: pointer;
            font-weight: 600;
            font-size: 12px;
            -webkit-tap-highlight-color: transparent;
        }
        .sj-yt-btn:active {
            background: rgba(255, 255, 255, 0.3);
        }
        .sj-yt-btn.active {
            background: #ff0033;
            color: #ffffff;
        }
        /* Zen Mode for both Desktop & iPad Mobile */
        body.sj-zen-active #secondary,
        body.sj-zen-active #comments,
        body.sj-zen-active ytm-item-section-renderer[section-identifier="related-items"],
        body.sj-zen-active ytm-comment-section-renderer,
        body.sj-zen-active ytd-rich-section-renderer,
        body.sj-zen-active ytd-reel-shelf-renderer,
        body.sj-zen-active ytm-reel-shelf-renderer {
            display: none !important;
        }
        #sj-yt-hud {
            position: fixed;
            top: 70px;
            right: 20px;
            background: rgba(15, 15, 15, 0.92);
            color: #fff;
            padding: 8px 14px;
            border-radius: 8px;
            font-family: -apple-system, sans-serif;
            font-size: 13px;
            font-weight: 600;
            z-index: 2147483647;
            pointer-events: none;
            border-left: 3px solid #ff0033;
        }
    `;
    document.head.appendChild(style);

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
        return document.querySelector('video');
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
        showHud(`🔊 Boost: ${Math.round(currentGain * 100)}%`);
    }

    function takeScreenshot() {
        const video = getVideo();
        if (!video || !video.videoWidth) return;

        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);

        const link = document.createElement('a');
        link.download = `yt-frame-${Math.floor(video.currentTime)}s.png`;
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

        // Supports both Desktop (#above-the-fold) and iPad/Mobile (ytm-slim-video-metadata-section-renderer)
        const target =
            document.querySelector('#above-the-fold #title') ||
            document.querySelector('ytm-slim-video-metadata-section-renderer') ||
            document.querySelector('#player-container-id');

        if (!target) return;

        const bar = document.createElement('div');
        bar.id = 'sj-yt-bar';
        bar.innerHTML = `
            <span>⚡ <strong id="sj-speed-val">1x</strong></span>
            <button class="sj-yt-btn" id="sj-spd-down">-0.25x</button>
            <button class="sj-yt-btn" id="sj-spd-reset">1x</button>
            <button class="sj-yt-btn" id="sj-spd-up">+0.25x</button>
            <button class="sj-yt-btn" id="sj-spd-2x">2x</button>
            <button class="sj-yt-btn" id="sj-spd-3x">3x</button>
            <span>🔊 <strong id="sj-vol-val">100%</strong></span>
            <button class="sj-yt-btn" id="sj-vol-100">100%</button>
            <button class="sj-yt-btn" id="sj-vol-200">200%</button>
            <button class="sj-yt-btn" id="sj-vol-300">300%</button>
            <button class="sj-yt-btn" id="sj-snap-btn">📸 Snap</button>
            <button class="sj-yt-btn ${zenMode ? 'active' : ''}" id="sj-zen-btn">🧘 Zen</button>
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

    setInterval(injectControlBar, 1000);
})();
