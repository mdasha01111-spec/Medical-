#pragma once
struct pib {
    char name[20];
    char surname[25];
    char secondName[25];
};
struct Patient {
    pib p;
    int age;
    char phone[15];
    char email[30];
    char date[15];
    char tim[10];
    char doctor[30];
    char symptoms[100];
};
bool isValidEmail(const char* email);
bool isValidPhone(const char* phone);
bool isValidAge(int age);
bool isEmailUnique(const char* email);
bool isEmailUniqueExcept(const char* email, const char* oldEmail);
void addPatient(Patient pat);
Patient* showAllPatients(int& n);
void printPatient(Patient& pat);
Patient searchByPhone(const char* phone, bool& found);
Patient searchByEmail(const char* email, bool& found);
void searchComplex(const char* doctor, const char* date);
void editByPhone(const char* phone);
void deleteByPhone(const char* phone);
void sortByDate();
