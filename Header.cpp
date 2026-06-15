#include "Header.h"
#include <algorithm>
#include <cctype>
#include <cstdio>
#include <cstring>
#include <fstream>
#include <iostream>
#include <vector>

using namespace std;

bool isValidEmail(const char* email) {
    return email != nullptr && strchr(email, '@') != nullptr;
}

bool isValidPhone(const char* phone) {
    if (phone == nullptr || phone[0] == '\0') {
        return false;
    }

    for (size_t i = 0; i < strlen(phone); i++) {
        const unsigned char ch = static_cast<unsigned char>(phone[i]);

        if (!isdigit(ch) && phone[i] != '+' && phone[i] != ' ' && phone[i] != '-' && phone[i] != '(' && phone[i] != ')') {
            return false;
        }
    }

    return true;
}

bool isValidAge(int age) {
    return age > 0 && age < 120;
}

bool isEmailUnique(const char* email) {
    ifstream f("record.dat", ios::binary);
    Patient temp;

    while (f.read((char*)&temp, sizeof(Patient))) {
        if (strcmp(temp.email, email) == 0) {
            return false;
        }
    }

    return true;
}

bool isEmailUniqueExcept(const char* email, const char* oldEmail) {
    ifstream f("record.dat", ios::binary);
    Patient temp;

    while (f.read((char*)&temp, sizeof(Patient))) {
        if (strcmp(temp.email, email) == 0 && strcmp(temp.email, oldEmail) != 0) {
            return false;
        }
    }

    return true;
}

void addPatient(Patient pat) {
    ofstream f("record.dat", ios::binary | ios::app);

    if (!f) {
        cout << "Cannot open record.dat for writing.\n";
        return;
    }

    f.write((char*)&pat, sizeof(Patient));
}

Patient* showAllPatients(int& n) {
    ifstream f("record.dat", ios::binary);

    if (!f) {
        n = 0;
        return nullptr;
    }

    vector<Patient> patients;
    Patient temp;

    while (f.read((char*)&temp, sizeof(Patient))) {
        patients.push_back(temp);
    }

    n = static_cast<int>(patients.size());

    if (n == 0) {
        return nullptr;
    }

    Patient* arr = new Patient[n];
    copy(patients.begin(), patients.end(), arr);

    return arr;
}

void printPatient(Patient& pat) {
    cout << "\nName: " << pat.p.name << " " << pat.p.surname << " " << pat.p.secondName << endl;
    cout << "Age: " << pat.age << endl;
    cout << "Phone: " << pat.phone << endl;
    cout << "Email: " << pat.email << endl;
    cout << "Date: " << pat.date << endl;
    cout << "Time: " << pat.tim << endl;
    cout << "Doctor: " << pat.doctor << endl;
    cout << "Symptoms: " << pat.symptoms << endl;
}

Patient searchByPhone(const char* phone, bool& found) {
    ifstream f("record.dat", ios::binary);
    Patient temp = {};
    found = false;

    while (f.read((char*)&temp, sizeof(Patient))) {
        if (strcmp(temp.phone, phone) == 0) {
            found = true;
            break;
        }
    }
    return temp;
}

Patient searchByEmail(const char* email, bool& found) {
    ifstream f("record.dat", ios::binary);
    Patient temp = {};
    found = false;

    while (f.read((char*)&temp, sizeof(Patient))) {
        if (strcmp(temp.email, email) == 0) {
            found = true;
            break;
        }
    }
    return temp;
}

void searchComplex(const char* doctor, const char* date) {
    ifstream f("record.dat", ios::binary);
    Patient temp;
    bool found = false;

    while (f.read((char*)&temp, sizeof(Patient))) {
        if (strcmp(temp.doctor, doctor) == 0 &&
            strcmp(temp.date, date) == 0) {
            printPatient(temp);
            found = true;
        }
    }

    if (!found) {
        cout << "Not found.\n";
    }
}

void editByPhone(const char* phone) {
    fstream f("record.dat", ios::binary | ios::in | ios::out);
    Patient temp;

    while (f.read((char*)&temp, sizeof(Patient))) {
        if (strcmp(temp.phone, phone) == 0) {
            char oldEmail[30];
            strcpy(oldEmail, temp.email);
            cout << "New email: ";
            cin >> temp.email;

            while (!isValidEmail(temp.email) ||
                !isEmailUniqueExcept(temp.email, oldEmail)) {
                cout << "Invalid email. Try again: ";
                cin >> temp.email;
            }

            cout << "New age: ";
            cin >> temp.age;

            while (!isValidAge(temp.age)) {
                cout << "Invalid age. Try again: ";
                cin >> temp.age;
            }

            f.seekp(-sizeof(Patient), ios::cur);
            f.write((char*)&temp, sizeof(Patient));
            cout << "Updated.\n";
            return;
        }
    }

    cout << "Not found.\n";
}

void deleteByPhone(const char* phone) {
    ifstream in("record.dat", ios::binary);
    ofstream out("temp.dat", ios::binary);
    Patient temp;
    bool found = false;

    if (!in || !out) {
        cout << "Cannot open file.\n";
        return;
    }

    while (in.read((char*)&temp, sizeof(Patient))) {
        if (strcmp(temp.phone, phone) != 0) {
            out.write((char*)&temp, sizeof(Patient));
        } else {
            found = true;
        }
    }

    in.close();
    out.close();

    if (remove("record.dat") != 0 || rename("temp.dat", "record.dat") != 0) {
        cout << "Cannot update record.dat.\n";
        return;
    }

    if (found) {
        cout << "Deleted.\n";
    } else {
        cout << "Not found.\n";
    }
}

void sortByDate() {
    int n;
    Patient* arr = showAllPatients(n);

    if (!arr) {
        return;
    }

    for (int i = 0; i < n - 1; i++)
        for (int j = i + 1; j < n; j++)
            if (strcmp(arr[i].date, arr[j].date) > 0)
                swap(arr[i], arr[j]);

    ofstream f("record.dat", ios::binary);
    for (int i = 0; i < n; i++)
        f.write((char*)&arr[i], sizeof(Patient));
    delete[] arr;
    cout << "Sorted.\n";
}
