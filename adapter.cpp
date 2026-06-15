#include "Header.h"
#include <emscripten.h>
#include <cstring>

extern "C" {

    EMSCRIPTEN_KEEPALIVE
    int addDataToFileWasm(
        const char *name,
        const char *surname,
        const char *secondName,
        int age,
        const char *phone,
        const char *email,
        const char *date,
        const char *tim,
        const char *doctor,
        const char *symptoms
    ) {

      if (!isValidAge(age) ||
    !isValidEmail(email) ||
    !isValidPhone(phone) ||
    !isEmailUnique(email)) 
{
    return 0;
}


        Patient pat;


        strncpy(pat.p.name, name, sizeof(pat.p.name)-1);
        pat.p.name[sizeof(pat.p.name)-1] = '\0';


        strncpy(pat.p.surname, surname, sizeof(pat.p.surname)-1);
        pat.p.surname[sizeof(pat.p.surname)-1] = '\0';


        strncpy(pat.p.secondName, secondName, sizeof(pat.p.secondName)-1);
        pat.p.secondName[sizeof(pat.p.secondName)-1] = '\0';


        pat.age = age;


        strncpy(pat.phone, phone, sizeof(pat.phone)-1);
        pat.phone[sizeof(pat.phone)-1] = '\0';


        strncpy(pat.email, email, sizeof(pat.email)-1);
        pat.email[sizeof(pat.email)-1] = '\0';


        strncpy(pat.date, date, sizeof(pat.date)-1);
        pat.date[sizeof(pat.date)-1] = '\0';


        strncpy(pat.tim, tim, sizeof(pat.tim)-1);
        pat.tim[sizeof(pat.tim)-1] = '\0';


        strncpy(pat.doctor, doctor, sizeof(pat.doctor)-1);
        pat.doctor[sizeof(pat.doctor)-1] = '\0';


        strncpy(pat.symptoms, symptoms, sizeof(pat.symptoms)-1);
        pat.symptoms[sizeof(pat.symptoms)-1] = '\0';


        addPatient(pat);

        return 1;
    }



    // Видалення запису адміністратором
    EMSCRIPTEN_KEEPALIVE
    int deletePatientWasm(const char* phone)
    {
        deleteByPhone(phone);

        return 1;
    }

}