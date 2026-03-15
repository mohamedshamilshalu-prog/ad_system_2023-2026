document.addEventListener('DOMContentLoaded', function () {
    var ads = [];
    var currentIndex = 0;
    var settings = {
        motion_enabled: true,
        motion_timeout: 30,
        motion_detected: false,
        bg_color: '#000000'
    };

    var isPlaying = false;
    var playbackTimer = null;
    var idleTimer = null;
    var forceStop = false;

    var container = document.getElementById('player-container');

    // Fetch Ads using XHR
    function fetchAds() {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', '/api/ads', true);
        xhr.onreadystatechange = function () {
            if (xhr.readyState === 4 && xhr.status === 200) {
                try {
                    ads = JSON.parse(xhr.responseText);
                    console.log('Ads loaded:', ads.length);
                    if (ads.length > 0 && !isPlaying) {
                        checkStatus();
                    }
                } catch (e) {
                    console.error('Failed to parse ads', e);
                }
            }
        };
        xhr.send();
    }

    // Fetch Status using XHR
    function checkStatus() {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', '/api/status', true);
        xhr.onreadystatechange = function () {
            if (xhr.readyState === 4 && xhr.status === 200) {
                try {
                    var newSettings = JSON.parse(xhr.responseText);

                    if (settings.last_updated !== undefined && newSettings.last_updated !== undefined && newSettings.last_updated > settings.last_updated) {
                        console.log('Update detected, refreshing player...');
                        window.location.reload();
                        return;
                    }

                    var motionStateChanged = settings.motion_detected !== newSettings.motion_detected;
                    var motionEnabledChanged = settings.motion_enabled !== newSettings.motion_enabled;
                    settings = newSettings;
                    handleState(motionStateChanged || motionEnabledChanged);
                } catch (e) {
                    console.error('Status check failed', e);
                }
            }
        };
        xhr.send();
    }

    // State Management
    function handleState(stateChanged) {
        var shouldPlay = !settings.motion_enabled || settings.motion_detected;

        if (shouldPlay) {
            if (forceStop || !isPlaying) {
                console.log('Starting Playback');
                container.style.display = 'block';
                container.style.opacity = '1';
                forceStop = false;
                if (!isPlaying) startPlayback();
            }
            if (settings.motion_detected) {
                clearTimeout(idleTimer);
                idleTimer = setTimeout(function () {
                    // Handled by backend
                }, settings.motion_timeout * 1000);
            }
        } else {
            if (!forceStop) {
                console.log('Stopping Playback (Idle)');
                container.style.opacity = 0;
                forceStop = true;
                stopCurrentVideo();
            }
        }
    }

    // Playback Logic
    function startPlayback() {
        if (ads.length === 0) return;
        isPlaying = true;
        showNextAd();
    }

    function showNextAd() {
        if (forceStop) return;
        if (ads.length === 0) return;

        if (currentIndex >= ads.length) {
            currentIndex = 0;
        }

        var currentSlide = container.querySelector('.active');
        if (currentSlide) {
            currentSlide.className = currentSlide.className.replace(' active', '');
            setTimeout(function () {
                if (currentSlide && currentSlide.parentNode) {
                    currentSlide.parentNode.removeChild(currentSlide);
                }
            }, 1000);
        }

        var ad = ads[currentIndex];
        var el = createMediaElement(ad);
        container.appendChild(el);

        var _force_reflow = el.offsetWidth;
        el.className += ' active';

        var duration = ad.duration * 1000;
        if (ad.type === 'video') {
            var video = el;
            var playPromise = video.play();
            if (playPromise !== undefined && playPromise.catch) {
                playPromise.catch(function (e) { console.log('Autoplay blocked', e); });
            }
            video.onended = function () {
                currentIndex = (currentIndex + 1) % ads.length;
                showNextAd();
            };
            // Fallback for Netsurf which DOES NOT support video events well:
            setTimeout(function () {
                if (video.parentNode) {
                    currentIndex = (currentIndex + 1) % ads.length;
                    showNextAd();
                }
            }, duration > 0 ? duration : 10000);
            return;
        }

        playbackTimer = setTimeout(function () {
            currentIndex = (currentIndex + 1) % ads.length;
            showNextAd();
        }, duration);
    }

    function createMediaElement(ad) {
        var el;
        if (ad.type === 'video') {
            el = document.createElement('video');
            el.src = ad.url;
            el.muted = true;
            el.className = 'media-slide';
            el.style.objectFit = 'contain';
        } else if (ad.type === 'ppt') {
            el = document.createElement('div');
            el.className = 'media-slide';
            el.style.backgroundColor = '#d24726';
            el.style.color = 'white';
            el.style.display = 'flex';
            el.style.justifyContent = 'center';
            el.style.alignItems = 'center';
            el.style.flexDirection = 'column';
            el.innerHTML = '<div style="font-size: 80px;">📊</div><h1 style="font-size: 40px; margin: 20px 0;">PPTX Loaded</h1><p>Native PPTX rendering not supported.</p><p>Please convert to MP4 or Image.</p>';
        } else {
            el = document.createElement('img');
            el.src = ad.url;
            el.className = 'media-slide';
            el.style.objectFit = 'contain';
        }
        return el;
    }

    function stopCurrentVideo() {
        var video = container.querySelector('video');
        if (video && video.pause) video.pause();
    }

    fetchAds();
    checkStatus();

    setInterval(checkStatus, 2000);
    setInterval(fetchAds, 30000);
});
