const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const RECORD_FILE = path.join(__dirname, 'record.dat');
const REVIEWS_FILE = path.join(__dirname, 'reviews.json');
const USERS_FILE = path.join(__dirname, 'users.json');
const PATIENT_RECORD_SIZE = 276;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'frontend')));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

function writeCString(buffer, offset, length, value) {
    const text = Buffer.from(String(value || ''), 'utf8');
    text.copy(buffer, offset, 0, Math.min(text.length, length - 1));
}

function readCString(buffer, offset, length) {
    const field = buffer.subarray(offset, offset + length);
    const end = field.indexOf(0);
    return field.subarray(0, end === -1 ? field.length : end).toString('utf8');
}

function createPatientRecord(data) {
    const record = Buffer.alloc(PATIENT_RECORD_SIZE);
    const age = parseInt(data.age, 10) || 0;

    writeCString(record, 0, 20, data.firstName);
    writeCString(record, 20, 25, data.lastName);
    writeCString(record, 45, 25, data.middleName);
    record.writeInt32LE(age, 72);
    writeCString(record, 76, 15, data.phone);
    writeCString(record, 91, 30, data.email);
    writeCString(record, 121, 15, data.date);
    writeCString(record, 136, 10, data.time);
    writeCString(record, 146, 30, data.doctor);
    writeCString(record, 176, 100, data.symptoms);

    return record;
}

function parsePatientRecord(record) {
    return {
        firstName: readCString(record, 0, 20),
        lastName: readCString(record, 20, 25),
        middleName: readCString(record, 45, 25),
        age: record.readInt32LE(72),
        phone: readCString(record, 76, 15),
        email: readCString(record, 91, 30),
        date: readCString(record, 121, 15),
        time: readCString(record, 136, 10),
        doctor: readCString(record, 146, 30),
        symptoms: readCString(record, 176, 100)
    };
}

function readAppointmentsFromFile() {
    if (!fs.existsSync(RECORD_FILE)) {
        return [];
    }

    const data = fs.readFileSync(RECORD_FILE);
    const appointments = [];

    for (let offset = 0; offset + PATIENT_RECORD_SIZE <= data.length; offset += PATIENT_RECORD_SIZE) {
        appointments.push(parsePatientRecord(data.subarray(offset, offset + PATIENT_RECORD_SIZE)));
    }

    return appointments;
}

function deleteAppointmentByIndex(index) {
    if (!fs.existsSync(RECORD_FILE)) {
        return false;
    }

    const data = fs.readFileSync(RECORD_FILE);
    const recordsCount = Math.floor(data.length / PATIENT_RECORD_SIZE);

    if (!Number.isInteger(index) || index < 0 || index >= recordsCount) {
        return false;
    }

    const before = data.subarray(0, index * PATIENT_RECORD_SIZE);
    const after = data.subarray((index + 1) * PATIENT_RECORD_SIZE, recordsCount * PATIENT_RECORD_SIZE);
    fs.writeFileSync(RECORD_FILE, Buffer.concat([before, after]));

    return true;
}

function updateAppointmentByIndex(index, patientData) {
    if (!fs.existsSync(RECORD_FILE)) {
        return false;
    }

    const data = fs.readFileSync(RECORD_FILE);
    const recordsCount = Math.floor(data.length / PATIENT_RECORD_SIZE);

    if (!Number.isInteger(index) || index < 0 || index >= recordsCount) {
        return false;
    }

    const before = data.subarray(0, index * PATIENT_RECORD_SIZE);
    const after = data.subarray((index + 1) * PATIENT_RECORD_SIZE, recordsCount * PATIENT_RECORD_SIZE);
    const updatedRecord = createPatientRecord(patientData);
    fs.writeFileSync(RECORD_FILE, Buffer.concat([before, updatedRecord, after]));

    return true;
}

function deleteAppointmentByPhone(phone) {
    if (!fs.existsSync(RECORD_FILE)) {
        return false;
    }

    const data = fs.readFileSync(RECORD_FILE);
    const keptRecords = [];
    let deleted = false;

    for (let offset = 0; offset + PATIENT_RECORD_SIZE <= data.length; offset += PATIENT_RECORD_SIZE) {
        const record = data.subarray(offset, offset + PATIENT_RECORD_SIZE);
        const patient = parsePatientRecord(record);

        if (!deleted && patient.phone === phone) {
            deleted = true;
            continue;
        }

        keptRecords.push(record);
    }

    if (deleted) {
        fs.writeFileSync(RECORD_FILE, Buffer.concat(keptRecords));
    }

    return deleted;
}

function validatePatient(data) {
    const age = parseInt(data.age, 10) || 0;

    if (!data.firstName || !data.lastName || !data.middleName) {
        return 'Заповніть ПІБ пацієнта.';
    }

    if (age <= 0 || age >= 120) {
        return 'Вік має бути від 1 до 119.';
    }

    if (!data.phone || !/^[+\d\s()-]+$/.test(data.phone)) {
        return 'Введіть коректний номер телефону.';
    }

    if (!data.email || !data.email.includes('@')) {
        return 'Введіть коректний email.';
    }

    if (!data.date || !data.time || !data.doctor || !data.symptoms) {
        return 'Заповніть дату, час, лікаря і симптоми.';
    }

    return null;
}

function readUsersFromFile() {
    if (!fs.existsSync(USERS_FILE)) {
        return [];
    }

    const raw = fs.readFileSync(USERS_FILE, 'utf8').trim();

    if (!raw) {
        return [];
    }

    const users = JSON.parse(raw);
    return Array.isArray(users) ? users : [];
}

function writeUsersToFile(users) {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
}

function findUserByEmail(email) {
    const normalizedEmail = normalizeEmail(email);
    return readUsersFromFile().find(user => user.email === normalizedEmail) || null;
}

function createUser(data) {
    const email = normalizeEmail(data.email);
    const password = String(data.password || data.accountPassword || '');

    if (!email || !email.includes('@')) {
        return { error: 'Введіть коректний email.' };
    }

    if (password.length < 4) {
        return { error: 'Пароль має містити щонайменше 4 символи.' };
    }

    const users = readUsersFromFile();

    if (users.some(user => user.email === email)) {
        return { error: 'Користувач з таким email вже існує.' };
    }

    const user = {
        id: Date.now().toString(36),
        email,
        password,
        createdAt: new Date().toISOString()
    };

    users.push(user);
    writeUsersToFile(users);

    return { user };
}

function validateUserPassword(email, password) {
    const user = findUserByEmail(email);
    return Boolean(user && user.password === String(password || ''));
}

function readReviewsFromFile() {
    if (!fs.existsSync(REVIEWS_FILE)) {
        return [];
    }

    const raw = fs.readFileSync(REVIEWS_FILE, 'utf8').trim();

    if (!raw) {
        return [];
    }

    const reviews = JSON.parse(raw);
    return Array.isArray(reviews) ? reviews : [];
}

function writeReviewsToFile(reviews) {
    fs.writeFileSync(REVIEWS_FILE, JSON.stringify(reviews, null, 2));
}

function deleteReviewByIndex(index) {
    const reviews = readReviewsFromFile();

    if (!Number.isInteger(index) || index < 0 || index >= reviews.length) {
        return false;
    }

    reviews.splice(index, 1);
    writeReviewsToFile(reviews);

    return true;
}

function validateReview(data) {
    const name = String(data?.name || '').trim();
    const text = String(data?.text || '').trim();
    const clinicRating = Number.parseInt(data?.clinicRating, 10);
    const doctorRating = Number.parseInt(data?.doctorRating, 10);

    if (name.length < 2) {
        return 'Введіть ім’я.';
    }

    if (text.length < 5) {
        return 'Відгук має містити щонайменше 5 символів.';
    }

    if (clinicRating < 1 || clinicRating > 5) {
        return 'Оцініть клініку від 1 до 5 зірок.';
    }

    if (!data.doctor) {
        return 'Оберіть лікаря, який вас лікував.';
    }

    if (doctorRating < 1 || doctorRating > 5) {
        return 'Оцініть лікаря від 1 до 5 зірок.';
    }

    return null;
}

app.post('/submit_patient', (req, res) => {
    const validationError = validatePatient(req.body);

    if (validationError) {
        return res.status(400).json({
            status: 'Validation Error',
            message: validationError
        });
    }

    try {
        const email = normalizeEmail(req.body.email);

        if (!findUserByEmail(email)) {
            if (!req.body.accountPassword) {
                return res.status(409).json({
                    status: 'Account Required',
                    message: 'Цей email ще не зареєстрований. Вкажіть пароль, щоб створити кабінет пацієнта.'
                });
            }

            const result = createUser({
                email,
                password: req.body.accountPassword
            });

            if (result.error) {
                return res.status(400).json({
                    status: 'Validation Error',
                    message: result.error
                });
            }
        }

        const record = createPatientRecord(req.body);
        fs.appendFileSync(RECORD_FILE, record);

        res.status(200).json({
            status: 'Success',
            message: 'Пацієнта успішно записано у record.dat.'
        });
    } catch (error) {
        console.error('Помилка запису у record.dat:', error);
        res.status(500).json({
            status: 'File Error',
            message: 'Не вдалося записати дані у record.dat.'
        });
    }
});

app.post('/api/register', (req, res) => {
    try {
        const result = createUser(req.body);

        if (result.error) {
            return res.status(400).json({
                status: 'Validation Error',
                message: result.error
            });
        }

        res.status(201).json({
            status: 'Success',
            message: 'Акаунт створено.'
        });
    } catch (error) {
        console.error('Помилка реєстрації:', error);
        res.status(500).json({
            status: 'File Error',
            message: 'Не вдалося створити акаунт.'
        });
    }
});

app.post('/api/account/appointments', (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password || '');

    if (!validateUserPassword(email, password)) {
        return res.status(401).json({
            status: 'Auth Error',
            message: 'Неправильний email або пароль.'
        });
    }

    try {
        const appointments = readAppointmentsFromFile()
            .filter(appointment => normalizeEmail(appointment.email) === email);

        res.json(appointments);
    } catch (error) {
        console.error('Помилка читання записів користувача:', error);
        res.status(500).json({
            status: 'File Error',
            message: 'Не вдалося завантажити ваші записи.'
        });
    }
});

app.get('/api/appointments', (req, res) => {
    try {
        res.json(readAppointmentsFromFile());
    } catch (error) {
        console.error('Помилка читання record.dat:', error);
        res.status(500).json({
            status: 'File Error',
            message: 'Не вдалося прочитати дані з record.dat.'
        });
    }
});

app.delete('/api/appointments/:index', (req, res) => {
    const index = Number.parseInt(req.params.index, 10);

    try {
        const deleted = deleteAppointmentByIndex(index);

        if (!deleted) {
            return res.status(404).json({
                status: 'Not Found',
                message: 'Запис не знайдено.'
            });
        }

        res.json({
            status: 'Success',
            message: 'Запис видалено з record.dat.'
        });
    } catch (error) {
        console.error('Помилка видалення запису з record.dat:', error);
        res.status(500).json({
            status: 'File Error',
            message: 'Не вдалося видалити запис з record.dat.'
        });
    }
});

app.put('/api/appointments/:index', (req, res) => {
    const index = Number.parseInt(req.params.index, 10);
    const validationError = validatePatient(req.body);

    if (validationError) {
        return res.status(400).json({
            status: 'Validation Error',
            message: validationError
        });
    }

    try {
        const updated = updateAppointmentByIndex(index, req.body);

        if (!updated) {
            return res.status(404).json({
                status: 'Not Found',
                message: 'Запис не знайдено.'
            });
        }

        res.json({
            status: 'Success',
            message: 'Запис оновлено у record.dat.'
        });
    } catch (error) {
        console.error('Помилка редагування запису у record.dat:', error);
        res.status(500).json({
            status: 'File Error',
            message: 'Не вдалося оновити запис у record.dat.'
        });
    }
});

app.post('/delete_patient', (req, res) => {
    const phone = String(req.body?.phone || '').trim();

    if (!phone) {
        return res.status(400).json({
            status: 'Validation Error',
            message: 'Не передано телефон пацієнта.'
        });
    }

    try {
        const deleted = deleteAppointmentByPhone(phone);

        if (!deleted) {
            return res.status(404).json({
                status: 'Not Found',
                message: 'Запис не знайдено.'
            });
        }

        res.json({
            status: 'Success',
            message: 'Запис видалено з record.dat.'
        });
    } catch (error) {
        console.error('Помилка видалення запису з record.dat:', error);
        res.status(500).json({
            status: 'File Error',
            message: 'Не вдалося видалити запис з record.dat.'
        });
    }
});

app.get('/api/reviews', (req, res) => {
    try {
        res.json(readReviewsFromFile());
    } catch (error) {
        console.error('Помилка читання reviews.json:', error);
        res.status(500).json({
            status: 'File Error',
            message: 'Не вдалося прочитати відгуки.'
        });
    }
});

app.post('/api/reviews', (req, res) => {
    const validationError = validateReview(req.body);

    if (validationError) {
        return res.status(400).json({
            status: 'Validation Error',
            message: validationError
        });
    }

    try {
        const reviews = readReviewsFromFile();
        const review = {
            id: Date.now().toString(36),
            name: String(req.body.name).trim(),
            text: String(req.body.text).trim(),
            clinicRating: Number.parseInt(req.body.clinicRating, 10),
            doctor: String(req.body.doctor).trim(),
            doctorRating: Number.parseInt(req.body.doctorRating, 10),
            createdAt: new Date().toISOString()
        };

        reviews.unshift(review);
        writeReviewsToFile(reviews);

        res.status(201).json({
            status: 'Success',
            review
        });
    } catch (error) {
        console.error('Помилка запису у reviews.json:', error);
        res.status(500).json({
            status: 'File Error',
            message: 'Не вдалося зберегти відгук.'
        });
    }
});

app.delete('/api/reviews/:index', (req, res) => {
    const index = Number.parseInt(req.params.index, 10);

    try {
        const deleted = deleteReviewByIndex(index);

        if (!deleted) {
            return res.status(404).json({
                status: 'Not Found',
                message: 'Відгук не знайдено.'
            });
        }

        res.json({
            status: 'Success',
            message: 'Відгук видалено.'
        });
    } catch (error) {
        console.error('Помилка видалення відгуку:', error);
        res.status(500).json({
            status: 'File Error',
            message: 'Не вдалося видалити відгук.'
        });
    }
});

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Сервер запущено: http://localhost:${PORT}`);
    });
}

module.exports = {
    app,
    createPatientRecord,
    parsePatientRecord,
    readAppointmentsFromFile,
    deleteAppointmentByIndex,
    updateAppointmentByIndex,
    deleteAppointmentByPhone,
    readReviewsFromFile,
    deleteReviewByIndex,
    readUsersFromFile,
    RECORD_FILE,
    REVIEWS_FILE,
    USERS_FILE,
    PATIENT_RECORD_SIZE
};
