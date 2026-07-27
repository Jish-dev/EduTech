const sidebarToggle = document.getElementById('sidebar-toggle');
if (sidebarToggle) {
    sidebarToggle.addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('show');
    });
}

const getStudents = () => JSON.parse(localStorage.getItem('students')) || [];
const getAttendance = () => JSON.parse(localStorage.getItem('attendance')) || [];
const saveStudents = (data) => localStorage.setItem('students', JSON.stringify(data));
const saveAttendance = (data) => localStorage.setItem('attendance', JSON.stringify(data));

// 1. Dashboard Logic
if (document.getElementById('dash-total-students')) {
    const students = getStudents();
    const attendance = getAttendance();
    document.getElementById('dash-total-students').innerText = students.length;
    document.getElementById('dash-total-days').innerText = attendance.length;

    // Calculate global average
    let totalPresent = 0;
    let totalRecords = 0;
    attendance.forEach(day => {
        Object.values(day.records).forEach(status => {
            totalRecords++;
            if (status === 'Present') totalPresent++;
        });
    });
    const avg = totalRecords === 0 ? 0 : Math.round((totalPresent / totalRecords) * 100);
    document.getElementById('dash-avg-attendance').innerText = avg + '%';
}

// 2. Student Management
if (document.getElementById('student-form')) {
    const studentForm = document.getElementById('student-form');
    const studentTable = document.getElementById('student-tbody');

    const renderStudents = () => {
        const students = getStudents();
        document.getElementById('student-count').innerText = students.length;
        studentTable.innerHTML = '';
        students.forEach((student, index) => {
            const initial = student.name.charAt(0).toUpperCase();
            studentTable.innerHTML += `
                <tr>
                    <td><input type="checkbox" class="form-check-input bg-dark border-secondary"></td>
                    <td>${student.roll}</td>
                    <td>
                        <div class="d-flex align-items-center gap-3">
                            <div class="avatar bg-primary bg-opacity-25 text-primary">${initial}</div>
                            <div>
                                <div class="fw-bold">${student.name}</div>
                                <div class="small text-muted">${student.email || 'No email'}</div>
                            </div>
                        </div>
                    </td>
                    <td><span class="badge bg-secondary bg-opacity-25 text-light">${student.course || 'General'}</span></td>
                    <td><span class="badge bg-success bg-opacity-25 text-success">Active</span></td>
                    <td class="text-end">
                        <button class="btn btn-sm btn-outline-light me-2"><i class="bi bi-pencil"></i></button>
                        <button class="btn btn-sm btn-outline-danger" onclick="deleteStudent(${index})"><i class="bi bi-trash"></i></button>
                    </td>
                </tr>
            `;
        });
    };

    window.deleteStudent = (index) => {
        if (confirm("Delete this student?")) {
            const students = getStudents();
            students.splice(index, 1);
            saveStudents(students);
            renderStudents();
        }
    };

    studentForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const students = getStudents();
        students.push({
            id: Date.now(),
            roll: document.getElementById('student-roll').value,
            name: document.getElementById('student-name').value,
            email: document.getElementById('student-email').value,
            course: document.getElementById('student-course').value
        });
        saveStudents(students);
        studentForm.reset();
        renderStudents();
        // Hide modal
        bootstrap.Modal.getInstance(document.getElementById('addStudentModal')).hide();
    });

    renderStudents();
}

// 3. Mark Attendance
if (document.getElementById('mark-tbody')) {
    const markTable = document.getElementById('mark-tbody');
    const attendanceDate = document.getElementById('attendance-date');
    attendanceDate.valueAsDate = new Date();

    const renderMarkTable = () => {
        const students = getStudents();
        document.getElementById('mark-total').innerText = students.length;
        markTable.innerHTML = '';

        students.forEach(student => {
            const initial = student.name.charAt(0).toUpperCase();
            markTable.innerHTML += `
                <tr>
                    <td>${student.roll}</td>
                    <td>
                        <div class="d-flex align-items-center gap-3">
                            <div class="avatar bg-primary bg-opacity-25 text-primary" style="width:32px;height:32px;font-size:14px;">${initial}</div>
                            <span>${student.name}</span>
                        </div>
                    </td>
                    <td><span class="text-muted">${student.course || '-'}</span></td>
                    <td>
                        <select class="form-select attendance-status border-secondary" data-id="${student.id}">
                            <option value="Present" class="text-success">Present</option>
                            <option value="Absent" class="text-danger">Absent</option>
                            <option value="Late" class="text-warning">Late</option>
                        </select>
                    </td>
                </tr>
            `;
        });
    };

    document.getElementById('mark-all-present').addEventListener('click', () => {
        document.querySelectorAll('.attendance-status').forEach(select => select.value = 'Present');
    });

    document.getElementById('save-attendance').addEventListener('click', () => {
        const date = attendanceDate.value;
        if (!date) return alert("Select a date.");
        const records = {};
        let p = 0, a = 0;
        document.querySelectorAll('.attendance-status').forEach(select => {
            records[select.getAttribute('data-id')] = select.value;
            if (select.value === 'Present') p++;
            else if (select.value === 'Absent') a++;
        });

        const attendance = getAttendance();
        const existingIndex = attendance.findIndex(a => a.date === date);
        if (existingIndex > -1) attendance[existingIndex].records = records;
        else attendance.push({ date, records });

        saveAttendance(attendance);
        document.getElementById('mark-present-count').innerText = p;
        document.getElementById('mark-absent-count').innerText = a;
        alert("Attendance synchronized!");
    });

    renderMarkTable();
}

// 4. Reports
if (document.getElementById('report-tbody')) {
    const reportTable = document.getElementById('report-tbody');
    const searchInput = document.getElementById('search-student');

    const renderReport = (searchTerm = '') => {
        const students = getStudents();
        const attendance = getAttendance();
        const totalDays = attendance.length;
        reportTable.innerHTML = '';

        students.filter(s => s.name.toLowerCase().includes(searchTerm.toLowerCase())).forEach(student => {
            let presentCount = 0, lateCount = 0;
            attendance.forEach(record => {
                if (record.records[student.id] === 'Present') presentCount++;
                if (record.records[student.id] === 'Late') lateCount++;
            });

            const percentage = totalDays === 0 ? 0 : ((presentCount / totalDays) * 100).toFixed(1);
            let badgeClass = percentage >= 75 ? 'bg-success' : (percentage >= 50 ? 'bg-warning' : 'bg-danger');

            reportTable.innerHTML += `
                <tr>
                    <td>${student.roll}</td>
                    <td class="fw-bold">${student.name}</td>
                    <td>${presentCount}</td>
                    <td>${lateCount}</td>
                    <td>${totalDays - presentCount - lateCount}</td>
                    <td style="width: 250px;">
                        <div class="d-flex align-items-center gap-2">
                            <div class="progress progress-thin w-100">
                                <div class="progress-bar ${badgeClass}" style="width: ${percentage}%"></div>
                            </div>
                            <span class="small fw-bold ${badgeClass.replace('bg-', 'text-')}">${percentage}%</span>
                        </div>
                    </td>
                    <td><button class="btn btn-sm btn-outline-light"><i class="bi bi-download"></i></button></td>
                </tr>
            `;
        });
    };

    searchInput.addEventListener('input', (e) => renderReport(e.target.value));
    renderReport();
}

// 5. Settings
if (document.getElementById('clear-data')) {
    document.getElementById('clear-data').addEventListener('click', () => {
        if (confirm("CRITICAL WARNING: This will permanently purge all database records. Proceed?")) {
            localStorage.clear();
            window.location.href = 'dashboard.html';
        }
    });
}


document.addEventListener('DOMContentLoaded', () => {
    const csvBtn = document.getElementById('export-csv-btn');
    const pdfBtn = document.getElementById('export-pdf-btn');

    if (csvBtn) {
        csvBtn.addEventListener('click', () => {
            const table = document.querySelector('table');
            let csvContent = "";
            const rows = table.querySelectorAll('tr');

            rows.forEach((row) => {
                const rowData = [];
                const cols = row.querySelectorAll('th, td');

                cols.forEach((col) => {
                    let data = col.innerText.replace(/"/g, '""').trim();
                    rowData.push(`"${data}"`);
                });

                csvContent += rowData.join(",") + "\n";
            });

            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);

            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'EduTech_Attendance_Report.csv');
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        });
    }

    if (pdfBtn) {
        pdfBtn.addEventListener('click', () => {
            const elementToPrint = document.querySelector('.table-responsive');

            // Configure the PDF output
            const opt = {
                margin: 0.5,
                filename: 'EduTech_Attendance_Report.pdf',
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2 },
                jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
            };

            html2pdf().set(opt).from(elementToPrint).save();
        });
    }
});


document.addEventListener('DOMContentLoaded', function () {

    const loginForm = document.querySelector('form');
    const emailInput = document.querySelector('input[type="email"]');
    const passwordInput = document.querySelector('input[type="password"]');

    const correctEmail = "admin@gmail.com";
    const correctPassword = "admin123";


    if (loginForm) {

        loginForm.addEventListener('submit', function (event) {

            event.preventDefault();

            const enteredEmail = emailInput.value;
            const enteredPassword = passwordInput.value;

            if (enteredEmail === correctEmail && enteredPassword === correctPassword) {
                console.log("Login successful! Redirecting to dashboard...");
                window.location.href = 'dashboard.html';
            } else {
                alert("Incorrect email or password. \n\nHint: Use admin@demo.com and password123");

                passwordInput.value = "";
            }
        });
    }
});


document.addEventListener('DOMContentLoaded', function () {
    const logoutButton = document.getElementById('logout-btn');

    if (logoutButton) {
        logoutButton.addEventListener('click', function (event) {
            event.preventDefault();
            const confirmLogout = confirm("Are you sure you want to log out?");

            if (confirmLogout) {
                window.location.href = 'index.html';
            }
        });
    }
});