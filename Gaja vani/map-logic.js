// ==========================================
// 1. SUPABASE CONFIGURATION (PASTE KEYS HERE)
// ==========================================
const SUPABASE_URL = 'https://exdngohfltuhhvviruse.supabase.co'; // <--- Line 2: Replace with your Project URL
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV4ZG5nb2hmbHR1aGh2dmlydXNlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5ODQ4MDUsImV4cCI6MjA4MTU2MDgwNX0.UOHxcC_ZGxix90liV615lxLQjmqtrN_e5OlpiB4c0lo';                // <--- Line 3: Replace with your Anon Key
// ==========================================
// 1. SUPABASE CONFIGURATION
// ==========================================
// REPLACE THESE WITH YOUR ACTUAL KEYS FROM SUPABASE DASHBOARD
           

// FIX: We use 'supabaseClient' instead of 'supabase' to avoid name conflict
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// ==========================================
// 2. MAP CONFIGURATION & DATA
// ==========================================
const dangerZones = [
    { name: "Nagarahole Entry (Hunsur)", lat: 12.2032, lng: 76.2875, radius: 2000 },
    { name: "Bandipur Highway Entry", lat: 11.8214, lng: 76.6828, radius: 2500 },
    { name: "Kushal Nagar Forest Path", lat: 12.4491, lng: 75.9614, radius: 1500 }
];

// Initialize Map
let map = L.map('map', { zoomControl: false }).setView([12.2958, 76.6394], 12);
let userMarker, userCircle;
let isFirstLocation = true;

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors',
    maxNativeZoom: 19,
    maxZoom: 22
}).addTo(map);

// Draw Danger Zones
dangerZones.forEach(zone => {
    L.circle([zone.lat, zone.lng], {
        color: '#D32F2F', fillColor: '#D32F2F', fillOpacity: 0.3, radius: zone.radius
    }).addTo(map).bindPopup(`<b>DANGER ZONE</b><br>${zone.name}`);
});

// ==========================================
// 3. TRACKING LOGIC
// ==========================================
const geoOptions = { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 };

function onLocationUpdate(position) {
    const { latitude, longitude, accuracy } = position.coords;
    document.getElementById('gps-accuracy').innerText = `±${Math.round(accuracy)}m`;

    if (!userMarker) {
        userMarker = L.marker([latitude, longitude]).addTo(map).bindPopup("You are here");
        userCircle = L.circle([latitude, longitude], { radius: accuracy, color: '#007bff', weight: 1, fillOpacity: 0.1 }).addTo(map);
    } else {
        userMarker.setLatLng([latitude, longitude]);
        userCircle.setLatLng([latitude, longitude]);
        userCircle.setRadius(accuracy);
    }

    if (isFirstLocation) {
        map.flyTo([latitude, longitude], 17);
        isFirstLocation = false;
    }
    checkSafety(latitude, longitude);
}

function handleLocationError(err) {
    console.warn("GPS Error:", err);
    document.getElementById('gps-accuracy').innerText = "Signal Lost";
}

if ("geolocation" in navigator) {
    navigator.geolocation.watchPosition(onLocationUpdate, handleLocationError, geoOptions);
}

// ==========================================
// 4. BUTTON FUNCTIONS (Fixed)
// ==========================================
function checkSafety(uLat, uLng) {
    let inDanger = false;
    let nearestDist = Infinity;
    dangerZones.forEach(zone => {
        const dist = map.distance([uLat, uLng], [zone.lat, zone.lng]);
        if (dist < nearestDist) nearestDist = dist;
        if (dist <= zone.radius) inDanger = true;
    });

    const dash = document.getElementById('dashboard');
    document.getElementById('proximity-dist').innerText = `${(nearestDist / 1000).toFixed(1)}km to zone`;

    if (inDanger) {
        dash.classList.add('danger');
        document.getElementById('status-text').innerText = "⚠️ DANGER";
        document.getElementById('action-info').innerHTML = `<b>Elephant Movement High:</b> Stay in vehicle!<br>Helpline: 1926`;
        if (navigator.vibrate) navigator.vibrate([300, 100, 300]);
    } else {
        dash.classList.remove('danger');
        document.getElementById('status-text').innerText = "SAFE";
        document.getElementById('action-info').innerText = "System active. No immediate threats.";
    }
}

function snapToUser() {
    if (userMarker) map.flyTo(userMarker.getLatLng(), 18);
    else alert("Waiting for GPS signal...");
}

function openInGoogleMaps() {
    if (userMarker) {
        const { lat, lng } = userMarker.getLatLng();
        window.open(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`, '_blank');
    } else {
        alert("Waiting for GPS signal...");
    }
}

function openReportModal() { document.getElementById('modal-overlay').style.display = 'block'; }
function closeReportModal() { document.getElementById('modal-overlay').style.display = 'none'; }

// ==========================================
// 5. SUBMIT LOGIC (Updated variable names)
// ==========================================
// Preview Logic
const mediaInput = document.getElementById('rep-media');
if(mediaInput) {
    mediaInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        const preview = document.getElementById('media-preview');
        preview.innerHTML = '';
        if (file && file.type.startsWith('image/')) {
            const img = document.createElement('img');
            img.src = URL.createObjectURL(file);
            img.style = "max-width: 100%; height: 100px; border-radius: 8px; object-fit: cover;";
            preview.appendChild(img);
        }
    });
}

// Submit Logic
const form = document.getElementById('gajavani-form');
if(form) {
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('submit-btn');
        const originalText = btn.innerText;

        if (!userMarker) {
            alert("GPS location required. Please wait for the blue dot.");
            return;
        }

        try {
            btn.disabled = true;
            btn.innerText = "Uploading... | ಅಪ್‌ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...";

            const email = document.getElementById('rep-email').value;
            const phone = document.getElementById('rep-phone').value;
            const type = document.getElementById('rep-type').value;
            const mediaFile = document.getElementById('rep-media').files[0];
            const lat = userMarker.getLatLng().lat;
            const lng = userMarker.getLatLng().lng;

            let mediaUrl = null;

            if (mediaFile) {
                const fileName = `${Date.now()}_${mediaFile.name.replace(/\s/g, '_')}`;
                
                // FIX: Using supabaseClient instead of supabase
                const { data, error: uploadError } = await supabaseClient.storage
                    .from('reports-media')
                    .upload(fileName, mediaFile);
                    
                if (uploadError) throw uploadError;

                const { data: urlData } = supabaseClient.storage
                    .from('reports-media')
                    .getPublicUrl(fileName);
                mediaUrl = urlData.publicUrl;
            }

            // FIX: Using supabaseClient instead of supabase
            const { error: dbError } = await supabaseClient
                .from('reports')
                .insert([{ 
                    email: email, 
                    phone: phone, 
                    report_type: type, 
                    latitude: lat, 
                    longitude: lng, 
                    media_url: mediaUrl 
                }]);

            if (dbError) throw dbError;

            document.getElementById('report-modal-content').innerHTML = `
                <div style="text-align:center; padding:20px;">
                    <div style="font-size: 50px; margin-bottom: 15px;">🙏</div>
                    <h2 style="color:var(--safe-green);">Thank You! | ಧನ್ಯವಾದಗಳು!</h2>
                    <p>Report submitted successfully.</p>
                    <button onclick="location.reload()" style="background:var(--safe-green); color:white; border:none; padding:12px 30px; border-radius:8px; font-weight:bold; margin-top:20px; cursor:pointer;">Return to Map</button>
                </div>
            `;

        } catch (err) {
            console.error(err);
            alert("Error: " + err.message);
            btn.disabled = false;
            btn.innerText = originalText;
        }
    });
}