let currentSong = new Audio();
let songs = [];
let currentSongIndex = 0;

function formatTime(seconds) {
    if (isNaN(seconds) || seconds < 0) {
        return "00:00";
    }
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

async function getSongs() {
    let a = await fetch("http://127.0.0.1:3000/songs/");
    let response = await a.text();
    let div = document.createElement("div");
    div.innerHTML = response;
    let as = div.getElementsByTagName("a");
    songs = [];
    for (let index = 0; index < as.length; index++) {
        const element = as[index];
        if (element.href.endsWith(".mp3")) {
            songs.push(element.href.split("/songs/")[1]);
        }
    }
    return songs;
}

const updatePlaybarInfo = (track) => {
    const cleanName = track.replaceAll("%20", " ").replace(".mp3", "");
    const parts = cleanName.split(" - ");
    const songTitle = parts.length > 1 ? parts[0].trim() : cleanName;
    const songArtist = parts.length > 1 ? parts[1].trim() : "Unknown Artist";
    const songTitleEl = document.querySelector(".playbar .song-title");
    const songArtistEl = document.querySelector(".playbar .song-artist");
    if (songTitleEl) songTitleEl.textContent = songTitle;
    if (songArtistEl) songArtistEl.textContent = songArtist;
};

const playMusic = (track, resumeTime = 0, autoplay = true) => {
    currentSong.src = "/songs/" + track;
    currentSong.currentTime = resumeTime;
    if (autoplay) {
        currentSong.play().catch(() => {
            document.getElementById("play").src = "play.svg";
        });
    }
    const playBtn = document.getElementById("play");
    if (playBtn) playBtn.src = autoplay ? "pause.svg" : "play.svg";
    updatePlaybarInfo(track);
    document.getElementById("currenttime").textContent = formatTime(0);
    document.getElementById("duration").textContent = formatTime(0);
    localStorage.setItem("currentSongIndex", currentSongIndex);
    localStorage.setItem("currentTime", currentSong.currentTime);
};

async function main() {
    songs = await getSongs();
    let savedIndex = parseInt(localStorage.getItem("currentSongIndex"), 10);
    let savedTime = parseFloat(localStorage.getItem("currentTime")) || 0;
    if (!isNaN(savedIndex) && savedIndex < songs.length) {
        currentSongIndex = savedIndex;
        playMusic(songs[currentSongIndex], savedTime, false);
    } else if (songs.length > 0) {
        currentSongIndex = 0;
        playMusic(songs[currentSongIndex], 0, false);
    }
    let songUL = document.querySelector(".songsList ul");
    if (songUL) {
        let html = "";
        for (const song of songs) {
            const cleanName = song.replaceAll("%20", " ").replace(".mp3", "");
            const parts = cleanName.split(" - ");
            const songTitle = parts.length > 1 ? parts[0].trim() : cleanName;
            const songArtist = parts.length > 1 ? parts[1].trim() : "Unknown Artist";
            html += `<li>
                        <img class="invert" src="music.svg" alt="Music Icon" />
                        <div class="info">
                            <div>${songTitle}</div>
                            <div>${songArtist}</div>
                        </div>
                        <div class="playnow">
                            <span>Play Now</span>
                            <img class="invert" src="play.svg" alt="play" />
                        </div>
                    </li>`;
        }
        songUL.innerHTML = html;
    }
    Array.from(document.querySelectorAll(".songsList li")).forEach((e, index) => {
        e.addEventListener("click", () => {
            const trackName = songs[index];
            currentSongIndex = index;
            playMusic(trackName);
        });
    });
    document.getElementById("play")?.addEventListener("click", () => {
        if (currentSong.paused) {
            currentSong.play();
            document.getElementById("play").src = "pause.svg";
            updatePlaybarInfo(songs[currentSongIndex]);
        } else {
            currentSong.pause();
            document.getElementById("play").src = "play.svg";
        }
    });
    document.getElementById("previous")?.addEventListener("click", () => {
        let newIndex = (currentSongIndex - 1 + songs.length) % songs.length;
        currentSongIndex = newIndex;
        playMusic(songs[newIndex]);
    });
    document.getElementById("next")?.addEventListener("click", () => {
        let newIndex = (currentSongIndex + 1) % songs.length;
        currentSongIndex = newIndex;
        playMusic(songs[newIndex]);
    });
    currentSong.addEventListener("timeupdate", () => {
        if (!isNaN(currentSong.duration)) {
            document.getElementById("currenttime").textContent = formatTime(currentSong.currentTime);
            document.getElementById("duration").textContent = formatTime(currentSong.duration);
            localStorage.setItem("currentTime", currentSong.currentTime);
            const circle = document.querySelector(".playbar .circle");
            if (circle) {
                let progress = (currentSong.currentTime / currentSong.duration) * 100;
                circle.style.left = progress + "%";
            }
        }
    });
    const seekbar = document.querySelector(".playbar .seekbar");
    if (seekbar) {
        seekbar.addEventListener("click", (e) => {
            const rect = seekbar.getBoundingClientRect();
            const offsetX = e.clientX - rect.left;
            const percentage = offsetX / rect.width;
            currentSong.currentTime = percentage * currentSong.duration;
            const circle = document.querySelector(".playbar .circle");
            if (circle) {
                circle.style.left = (percentage * 100) + "%";
            }
        });
    }
    currentSong.addEventListener("ended", () => {
        let newIndex = (currentSongIndex + 1) % songs.length;
        currentSongIndex = newIndex;
        playMusic(songs[newIndex]);
        const circle = document.querySelector(".playbar .circle");
        if (circle) circle.style.left = "0%";
    });
    document.querySelector(".hamburger")?.addEventListener("click", () => {
        const leftSidebar = document.querySelector(".left");
        if (leftSidebar) {
            leftSidebar.classList.toggle("show");
        }
    });
    document.querySelector(".right")?.addEventListener("click", (e) => {
        const leftSidebar = document.querySelector(".left");
        if (leftSidebar.classList.contains("show") && !leftSidebar.contains(e.target) && !e.target.closest(".hamburger")) {
            leftSidebar.classList.remove("show");
        }
    });
    let volumeInput = document.querySelector(".volume-range");
    if (volumeInput) {
        currentSong.volume = volumeInput.value / 100;
        volumeInput.addEventListener("change", (e) => {
            let volume = e.target.value / 100;
            currentSong.volume = volume;
        });
    }
}
main();
