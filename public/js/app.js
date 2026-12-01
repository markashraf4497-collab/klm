function showSection(id, afterLoad) {
    document.querySelectorAll('.page-section').forEach(function(section) {
        section.style.display = 'none';
    });

    var target = document.getElementById('sec-' + id);
    if (target) {
        target.style.display = 'block';
        window.scrollTo(0, 0);
    }

    document.querySelectorAll('.nav-link').forEach(function(link) {
        link.classList.toggle('active', link.getAttribute('data-section') === id);
    });

    if (id === 'doctors') {
        loadSpecialtiesForFilter();
        var specialtyFilter = document.getElementById('filter-specialty');
        loadDoctors(specialtyFilter ? specialtyFilter.value : '');
    }

    if (id === 'appointments') loadAppointments();

    if (id === 'booking') {
        loadSpecialties(afterLoad);
        setupInputEvents();
    }
}

function goToBooking(specialtyId) {
    showSection('booking', function() {
        var specialty = document.getElementById('specialty-select');
        if (specialty) {
            specialty.value = String(specialtyId);
            loadDoctorsBySpecialty(String(specialtyId));
        }
    });
}

function goToBookingWithDoctor(specialtyId, doctorId) {
    showSection('booking', function() {
        var specialty = document.getElementById('specialty-select');
        if (specialty) {
            specialty.value = String(specialtyId);
            loadDoctorsBySpecialty(String(specialtyId), String(doctorId));
        }
    });
}

document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.nav-link[data-section]').forEach(function(link) {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            showSection(this.getAttribute('data-section'));
        });
    });
    showSection('home');
    initSearch();
    initCanvas();
    initBookingEvents();
    initContactForm();
    var refreshBtn = document.getElementById('btn-refresh-appointments');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', loadAppointments);
    }
});

function initSearch() {
    var searchButton = document.getElementById('btn-prompt-search');
    var homeButton = document.getElementById('btn-quick-search');

    function searchDoctors() {
        var query = prompt('Enter the dentist name:');
        if (query === null) return;

        var specialty = document.getElementById('filter-specialty');
        var specialtyId = specialty ? specialty.value : '';

        loadDoctors(specialtyId, query.trim());
    }

    if (searchButton) {
        searchButton.addEventListener('click', searchDoctors);
    }

    if (homeButton) {
        homeButton.addEventListener('click', function() {
            showSection('doctors');
            setTimeout(searchDoctors, 100);
        });
    }
}

function initCanvas() {
    var canvas = document.getElementById('ecg-canvas');
    if (!canvas) return;
    var ctx    = canvas.getContext('2d');
    var W      = canvas.width;
    var H      = canvas.height;
    var points = [];
    var x      = 0;

    function drawGrid() {
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth   = 1;
        for (var gx = 0; gx < W; gx += 20) {
            ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
        }
        for (var gy = 0; gy < H; gy += 20) {
            ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
        }
    }

    function getY(pos) {
        var c = pos % 160;
        var b = H / 2;
        if (c > 30 && c < 45)  return b - Math.sin((c - 30)  / 15 * Math.PI) * 12;
        if (c >= 50 && c < 55) return b + 10;
        if (c >= 55 && c < 65) return b - 45;
        if (c >= 65 && c < 72) return b + 25;
        if (c > 90 && c < 120) return b - Math.sin((c - 90)  / 30 * Math.PI) * 18;
        return b;
    }

    function render() {
        ctx.fillStyle = 'rgba(15,23,42,0.25)';
        ctx.fillRect(0, 0, W, H);
        drawGrid();
        x += 2.5;
        if (x > W) { x = 0; points = []; }
        var y = getY(x);
        points.push({ x: x, y: y });
        ctx.beginPath();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth   = 2.5;
        ctx.shadowColor = '#0284c7';
        ctx.shadowBlur  = 8;
        for (var i = 0; i < points.length; i++) {
            if (i === 0) ctx.moveTo(points[i].x, points[i].y);
            else         ctx.lineTo(points[i].x, points[i].y);
        }
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fillStyle  = '#f43f5e';
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur  = 12;
        ctx.fill();
        ctx.shadowBlur  = 0;
        requestAnimationFrame(render);
    }
    render();
}

function getTodayDate() {
    var today = new Date();
    var month = String(today.getMonth() + 1).padStart(2, '0');
    var day = String(today.getDate()).padStart(2, '0');
    return today.getFullYear() + '-' + month + '-' + day;
}

function setupInputEvents() {
    var form = document.getElementById('booking-form');
    if (!form || form.getAttribute('data-events-ready') === 'yes') return;

    form.setAttribute('data-events-ready', 'yes');

    form.querySelectorAll('input, select, textarea').forEach(function(field) {
        field.addEventListener('focus', function() {
            this.classList.remove('input-error');
        });

        field.addEventListener('blur', function() {
            if (this.hasAttribute('required') && !this.value.trim()) {
                this.classList.add('input-error');
            } else {
                this.classList.remove('input-error');
            }
        });
    });

    var dateInput = document.getElementById('appointment_date');
    if (dateInput) dateInput.min = getTodayDate();
}

function validateForm() {
    var name = document.getElementById('patient_name').value.trim();
    var phone = document.getElementById('patient_phone').value.trim();
    var email = document.getElementById('patient_email').value.trim();
    var specialty = document.getElementById('specialty-select').value;
    var doctor = document.getElementById('doctor-select').value;
    var date = document.getElementById('appointment_date').value;
    var time = document.getElementById('appointment_time').value;
    var errorBox = document.getElementById('error-box');

    errorBox.style.display = 'none';
    errorBox.textContent = '';

    var message = '';

    if (!/^[A-Za-z\u0600-\u06FF\s'-]{3,}$/.test(name)) {
        message = 'Please enter a valid full name (Arabic or English, at least 3 letters).';
    } else if (!/^01[0125][0-9]{8}$/.test(phone)) {
        message = 'Enter a valid 11-digit Egyptian mobile number.';
    } else if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        message = 'Please enter a valid email address or leave it empty.';
    } else if (!specialty) {
        message = 'Please choose a dental department.';
    } else if (!doctor) {
        message = 'Please choose a dentist.';
    } else if (!date) {
        message = 'Please choose an appointment date.';
    } else if (!time) {
        message = 'Please choose an appointment time.';
    } else if (date < getTodayDate()) {
        message = 'Appointment date cannot be in the past.';
    } else if (date === getTodayDate()) {
        var now = new Date();
        var selectedTime = time.split(':');
        var selectedMinutes = Number(selectedTime[0]) * 60 + Number(selectedTime[1]);
        var currentMinutes = now.getHours() * 60 + now.getMinutes();
        if (selectedMinutes <= currentMinutes) {
            message = 'Please choose a time later than the current time.';
        }
    }

    if (message) {
        errorBox.textContent = message;
        errorBox.style.display = 'block';
        return false;
    }

    return true;
}

function loadSpecialties(callback) {
    var select = document.getElementById('specialty-select');
    if (!select) return;

    var doctorSelect = document.getElementById('doctor-select');
    var dateInput = document.getElementById('appointment_date');
    var timeInput = document.getElementById('appointment_time');

    if (doctorSelect) {
        doctorSelect.innerHTML = '<option value="">-- Select Department First --</option>';
        doctorSelect.disabled = true;
    }
    if (dateInput) dateInput.disabled = true;
    if (timeInput) timeInput.disabled = true;

    var xhr = new XMLHttpRequest();
    xhr.open('GET', '/api/specialties', true);

    xhr.onreadystatechange = function() {
        if (xhr.readyState !== 4) return;

        if (xhr.status === 200) {
            try {
                var result = JSON.parse(xhr.responseText);
                var html = '<option value="">-- Choose Department --</option>';

                result.data.forEach(function(item) {
                    html += '<option value="' + item.specialty_id + '">' + item.name + '</option>';
                });

                select.innerHTML = html;
            } catch (error) {
                select.innerHTML = '<option value="">Could not load departments</option>';
            }
        } else {
            select.innerHTML = '<option value="">Could not load departments</option>';
        }

        updateFee();
        if (callback) callback();
    };

    xhr.onerror = function() {
        select.innerHTML = '<option value="">Server connection failed</option>';
        if (callback) callback();
    };

    xhr.send();
}

function loadDoctorsBySpecialty(specialtyId, selectedDoctorId) {
    var select = document.getElementById('doctor-select');
    if (!select) return;

    var dateInput = document.getElementById('appointment_date');
    var timeInput = document.getElementById('appointment_time');

    if (!specialtyId) {
        select.innerHTML = '<option value="">-- Select Department First --</option>';
        select.disabled = true;
        dateInput.disabled = true;
        timeInput.disabled = true;
        updateFee();
        return;
    }

    select.disabled = true;
    select.innerHTML = '<option value="">Loading dentists...</option>';

    var xhr = new XMLHttpRequest();
    xhr.open('GET', '/api/doctors?specialty_id=' + encodeURIComponent(specialtyId), true);

    xhr.onreadystatechange = function() {
        if (xhr.readyState !== 4) return;

        if (xhr.status === 200) {
            try {
                var result = JSON.parse(xhr.responseText);
                var html = '<option value="">-- Choose Dentist --</option>';

                result.data.forEach(function(doctor) {
                    html += '<option value="' + doctor.doctor_id + '" data-fee="' + doctor.consultation_fee + '">'
                          + doctor.full_name + ' - ' + doctor.room_number
                          + ' (' + doctor.consultation_fee + ' EGP)</option>';
                });

                select.innerHTML = html;
                select.disabled = false;

                if (selectedDoctorId) {
                    select.value = String(selectedDoctorId);
                }

                var doctorChosen = select.value !== '';
                dateInput.disabled = !doctorChosen;
                timeInput.disabled = !doctorChosen;
                updateFee();
            } catch (error) {
                select.innerHTML = '<option value="">Could not load dentists</option>';
            }
        } else {
            select.innerHTML = '<option value="">Could not load dentists</option>';
        }
    };

    xhr.onerror = function() {
        select.innerHTML = '<option value="">Server connection failed</option>';
    };

    xhr.send();
}

function updateFee() {
    var sel      = document.getElementById('doctor-select');
    var insurance = document.getElementById('check-insurance') ? document.getElementById('check-insurance').checked : false;
    var xray      = document.getElementById('check-ecg')       ? document.getElementById('check-ecg').checked       : false;
    var cleaning  = document.getElementById('check-sugar')     ? document.getElementById('check-sugar').checked     : false;
    var display   = document.getElementById('fee-display');
    var base = 0;
    if (sel && sel.selectedIndex > 0) {
        base = parseFloat(sel.options[sel.selectedIndex].getAttribute('data-fee')) || 0;
    }
    var extra    = (xray ? 100 : 0) + (cleaning ? 150 : 0);
    var subtotal = base + extra;
    var total    = insurance ? Math.round(subtotal * 0.80) : subtotal;
    if (display) {
        display.textContent = Math.max(0, total) + ' EGP' + (insurance ? ' (20% discount)' : '');
    }
}

function playSound() {
    var audio = document.getElementById('alert-sound');
    if (audio) {
        audio.play().catch(function() {
            var ctx = new (window.AudioContext || window.webkitAudioContext)();
            var osc = ctx.createOscillator();
            osc.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.3);
        });
    }
}

function initBookingEvents() {
    document.addEventListener('change', function(e) {
        if (!e.target) return;

        if (e.target.id === 'specialty-select') {
            loadDoctorsBySpecialty(e.target.value);
        }

        if (e.target.id === 'doctor-select') {
            var hasDoctor = e.target.value !== '';
            document.getElementById('appointment_date').disabled = !hasDoctor;
            document.getElementById('appointment_time').disabled = !hasDoctor;
            updateFee();
        }

        if (e.target.id === 'check-insurance' ||
            e.target.id === 'check-ecg' ||
            e.target.id === 'check-sugar') {
            updateFee();
        }
    });

    document.addEventListener('input', function(e) {
        if (e.target && e.target.id === 'pain_range') {
            var output = document.getElementById('pain-output');
            if (output) output.textContent = e.target.value + ' / 10';
        }
    });

    document.addEventListener('submit', function(e) {
        if (!e.target || e.target.id !== 'booking-form') return;
        e.preventDefault();

        if (!validateForm()) return;

        var button = document.getElementById('btn-submit-booking');
        var successBox = document.getElementById('success-box');
        var errorBox = document.getElementById('error-box');

        button.disabled = true;
        button.textContent = 'Booking...';

        var extraDetails = [];
        var age = document.getElementById('patient_age').value;
        var gender = document.querySelector('input[name="gender"]:checked');
        var shift = document.querySelector('input[name="shift"]:checked');
        var pain = document.getElementById('pain_range').value;

        if (age) extraDetails.push('Age: ' + age);
        if (gender) extraDetails.push('Gender: ' + gender.value);
        if (shift) extraDetails.push('Preferred shift: ' + shift.value);
        extraDetails.push('Pain level: ' + pain + '/10');

        if (document.getElementById('check-ecg').checked) extraDetails.push('Panoramic X-Ray');
        if (document.getElementById('check-sugar').checked) extraDetails.push('Scaling and polishing');
        if (document.getElementById('check-insurance').checked) extraDetails.push('Health insurance');

        var notes = document.getElementById('notes').value.trim();
        if (notes) extraDetails.push('Complaint: ' + notes);

        var payload = {
            patient_name: document.getElementById('patient_name').value.trim(),
            patient_phone: document.getElementById('patient_phone').value.trim(),
            patient_email: document.getElementById('patient_email').value.trim(),
            specialty_id: document.getElementById('specialty-select').value,
            doctor_id: document.getElementById('doctor-select').value,
            appointment_date: document.getElementById('appointment_date').value,
            appointment_time: document.getElementById('appointment_time').value,
            notes: extraDetails.join(' | ')
        };

        var xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/appointments', true);
        xhr.setRequestHeader('Content-Type', 'application/json');

        xhr.onreadystatechange = function() {
            if (xhr.readyState !== 4) return;

            button.disabled = false;
            button.textContent = 'Confirm & Submit Dental Booking 🦷';

            var result = {};
            try {
                result = JSON.parse(xhr.responseText);
            } catch (error) {
                result.error = 'The server returned an invalid response.';
            }

            if (xhr.status === 200 || xhr.status === 201) {
                playSound();
                successBox.textContent = 'Booking confirmed! Your booking number is #' + result.appointment_id + '.';
                successBox.style.display = 'block';
                errorBox.style.display = 'none';

                e.target.reset();
                document.getElementById('doctor-select').innerHTML = '<option value="">-- Select Department First --</option>';
                document.getElementById('doctor-select').disabled = true;
                document.getElementById('appointment_date').disabled = true;
                document.getElementById('appointment_time').disabled = true;
                document.getElementById('appointment_date').min = getTodayDate();
                document.getElementById('pain-output').textContent = '4 / 10';
                updateFee();
            } else {
                errorBox.textContent = result.error || 'Booking failed. Please try again.';
                errorBox.style.display = 'block';
                successBox.style.display = 'none';
            }
        };

        xhr.onerror = function() {
            button.disabled = false;
            button.textContent = 'Confirm & Submit Dental Booking 🦷';
            errorBox.textContent = 'Could not connect to the server. Please try again.';
            errorBox.style.display = 'block';
        };

        xhr.send(JSON.stringify(payload));
    });
}

function loadSpecialtiesForFilter() {
    var select = document.getElementById('filter-specialty');
    if (!select) return;

    if (select.getAttribute('data-loaded') !== 'yes') {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', '/api/specialties', true);

        xhr.onreadystatechange = function() {
            if (xhr.readyState !== 4) return;

            if (xhr.status === 200) {
                try {
                    var result = JSON.parse(xhr.responseText);
                    var html = '<option value="">All Specialties</option>';

                    result.data.forEach(function(item) {
                        html += '<option value="' + item.specialty_id + '">' + item.name + '</option>';
                    });

                    select.innerHTML = html;
                    select.setAttribute('data-loaded', 'yes');
                } catch (error) {
                    select.innerHTML = '<option value="">Could not load specialties</option>';
                }
            }
        };

        xhr.send();
    }

    if (select.getAttribute('data-events-ready') !== 'yes') {
        select.addEventListener('change', function() {
            loadDoctors(this.value);
        });
        select.setAttribute('data-events-ready', 'yes');
    }
}

var doctorSearchRequest = null;

function loadDoctors(specialtyId, query) {
    var container = document.getElementById('doctors-container');
    var spinner = document.getElementById('loading-spinner');
    if (!container) return;

    if (doctorSearchRequest) doctorSearchRequest.abort();

    if (spinner) spinner.style.display = 'block';
    container.innerHTML = '';

    var url = '/api/doctors';
    if (specialtyId) url += '?specialty_id=' + encodeURIComponent(specialtyId);

    var xhr = new XMLHttpRequest();
    doctorSearchRequest = xhr;
    xhr.open('GET', url, true);

    xhr.onreadystatechange = function() {
        if (xhr.readyState !== 4) return;
        if (doctorSearchRequest !== xhr) return;

        if (spinner) spinner.style.display = 'none';

        if (xhr.status === 200) {
            try {
                var result = JSON.parse(xhr.responseText);
                var doctors = result.data || [];
                var searchText = (query || '').trim().toLowerCase();

                if (searchText) {
                    doctors = doctors.filter(function(doctor) {
                        var name = (doctor.full_name || '').toLowerCase();
                        return name.indexOf(searchText) !== -1;
                    });
                }

                renderDoctors(doctors);
            } catch (error) {
                container.innerHTML = '<p class="search-message">Could not read the dentists list.</p>';
            }
        } else {
            container.innerHTML = '<p class="search-message">Failed to load dentists. Please try again.</p>';
        }
    };

    xhr.onerror = function() {
        if (spinner) spinner.style.display = 'none';
        container.innerHTML = '<p class="search-message">Server connection failed.</p>';
    };

    xhr.send();
}

function renderDoctors(list) {
    var container = document.getElementById('doctors-container');
    if (!container) return;

    if (list.length === 0) {
        container.innerHTML = '<p class="search-message">No dentists match your search.</p>';
        return;
    }

    var html = '';

    list.forEach(function(doctor) {
        html += '<div class="card card-hover-effect">'
              + '<div class="card-icon">👨‍⚕️</div>'
              + '<h3 class="card-title">' + doctor.full_name + '</h3>'
              + '<div class="doctor-qualification">' + doctor.qualification + '</div>'
              + '<p class="card-desc">'
              + '📍 ' + doctor.room_number + '<br>'
              + '🗓️ ' + (doctor.available_days || 'Daily') + '<br>'
              + '💵 <strong>' + doctor.consultation_fee + ' EGP</strong>'
              + '</p>'
              + '<a href="#" class="btn btn-primary btn-sm doctor-book-button"'
              + ' onclick="goToBookingWithDoctor(' + doctor.specialty_id + ',' + doctor.doctor_id + ');return false;">'
              + 'Book 📅</a>'
              + '</div>';
    });

    container.innerHTML = html;
}

function loadAppointments() {
    var tbody = document.getElementById('appointments-list-body');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="9">Loading...</td></tr>';
    var xhr = new XMLHttpRequest();
    xhr.open('GET', '/api/appointments', true);
    xhr.onreadystatechange = function() {
        if (xhr.readyState !== 4) return;
        if (xhr.status === 200) {
            var res = JSON.parse(xhr.responseText);
            renderAppointments(res.data || []);
        } else {
            tbody.innerHTML = '<tr><td colspan="9">Failed to load.</td></tr>';
        }
    };
    xhr.send();
}

function renderAppointments(list) {
    var tbody = document.getElementById('appointments-list-body');
    if (!tbody) return;
    if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9">No appointments found.</td></tr>';
        return;
    }
    var html = '';
    list.forEach(function(a) {
        var badge = a.status === 'cancelled' ? 'badge-cancelled'
                  : a.status === 'pending'   ? 'badge-pending'
                  : 'badge-confirmed';
        html += '<tr>'
              + '<td><strong>#' + a.appointment_id + '</strong></td>'
              + '<td>' + (a.patient_name  || '-') + '</td>'
              + '<td>' + (a.patient_phone || '-') + '</td>'
              + '<td>' + (a.doctor_name   || '-') + ' (' + (a.room_number || '-') + ')</td>'
              + '<td>' + (a.specialty_name || '-') + '</td>'
              + '<td>' + (a.appointment_date
                    ? (a.appointment_date instanceof Date
                        ? [
                            a.appointment_date.getFullYear(),
                            String(a.appointment_date.getMonth() + 1).padStart(2, '0'),
                            String(a.appointment_date.getDate()).padStart(2, '0')
                          ].join('-')
                        : String(a.appointment_date).slice(0, 10))
                    : '-') + '</td>'
              + '<td>' + (a.appointment_time || '-') + '</td>'
              + '<td><span class="badge ' + badge + '">' + (a.status || 'confirmed') + '</span></td>'
              + '<td><button onclick="cancelAppointment(' + a.appointment_id + ')" class="btn btn-danger btn-sm">Cancel</button></td>'
              + '</tr>';
    });
    tbody.innerHTML = html;
}

function cancelAppointment(id) {
    if (!confirm('Cancel appointment #' + id + '?')) return;
    var xhr = new XMLHttpRequest();
    xhr.open('DELETE', '/api/appointments/' + id, true);
    xhr.onreadystatechange = function() {
        if (xhr.readyState !== 4) return;
        var box = document.getElementById('status-alert');
        if (xhr.status === 200) {
            if (box) {
                box.className     = 'alert alert-success';
                box.style.display = 'block';
                box.textContent   = 'Appointment #' + id + ' cancelled.';
                setTimeout(function() { box.style.display = 'none'; }, 4000);
            }
            loadAppointments();
        } else {
            alert('Error cancelling appointment.');
        }
    };
    xhr.send();
}

function initContactForm() {
    document.addEventListener('submit', function(e) {
        if (!e.target || e.target.id !== 'contact-form') return;
        e.preventDefault();
        var name    = document.getElementById('contact_name').value.trim();
        var email   = document.getElementById('contact_email').value.trim();
        var phone   = document.getElementById('contact_phone').value.trim();
        var message = document.getElementById('contact_message').value.trim();
        var box     = document.getElementById('contact-alert');
        if (!name || !email || !message) {
            box.className     = 'alert alert-danger';
            box.textContent   = 'Please fill all required fields.';
            box.style.display = 'block';
            return;
        }
        var xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/contact', true);
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.onreadystatechange = function() {
            if (xhr.readyState !== 4) return;
            if (xhr.status === 200) {
                var res = JSON.parse(xhr.responseText);
                box.className     = 'alert alert-success';
                box.textContent   = res.message;
                box.style.display = 'block';
                e.target.reset();
            } else {
                box.className     = 'alert alert-danger';
                box.textContent   = 'Failed to send message.';
                box.style.display = 'block';
            }
        };
        xhr.send(JSON.stringify({ name: name, email: email, phone: phone, message: message }));
    });
}
