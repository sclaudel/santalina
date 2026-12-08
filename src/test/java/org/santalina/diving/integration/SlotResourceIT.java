package org.santalina.diving.integration;

import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import io.restassured.http.ContentType;
import jakarta.transaction.Transactional;
import org.junit.jupiter.api.Test;
import org.santalina.diving.domain.AppConfigEntry;
import org.santalina.diving.domain.DiveSlot;
import org.santalina.diving.domain.User;
import org.santalina.diving.domain.UserRole;

import java.time.LocalDate;
import java.time.LocalTime;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.*;

/**
 * Tests d'intégration de l'endpoint /api/slots.
 */
@QuarkusTest
class SlotResourceIT {

    // ── fixtures ──────────────────────────────────────────────────────────────

    @Transactional
    long createDiveDirector(String email, String lastName) {
        User dp = new User();
        dp.email        = email;
        dp.firstName    = "DP";
        dp.lastName     = lastName;
        dp.passwordHash = "x";
        dp.activated    = true;
        dp.role         = UserRole.DIVE_DIRECTOR;
        dp.roles        = java.util.Set.of(UserRole.DIVE_DIRECTOR);
        dp.persist();
        return dp.id;
    }

    @Transactional
    long createSlotWithCreator(String email, String phone) {
        User creator = new User();
        creator.email        = email;
        creator.firstName    = "Createur";
        creator.lastName     = "TEST";
        creator.passwordHash = "x";
        creator.phone        = phone;
        creator.activated    = true;
        creator.role         = UserRole.DIVE_DIRECTOR;
        creator.roles        = java.util.Set.of(UserRole.DIVE_DIRECTOR);
        creator.persist();

        DiveSlot slot = new DiveSlot();
        slot.slotDate   = LocalDate.of(2099, 6, 15);
        slot.startTime  = LocalTime.of(9, 0);
        slot.endTime    = LocalTime.of(12, 0);
        slot.diverCount = 5;
        slot.createdBy  = creator;
        slot.persist();
        return slot.id;
    }

    @Transactional
    long createSlotWithoutCreator() {
        DiveSlot slot = new DiveSlot();
        slot.slotDate   = LocalDate.of(2099, 6, 15);
        slot.startTime  = LocalTime.of(9, 0);
        slot.endTime    = LocalTime.of(12, 0);
        slot.diverCount = 5;
        slot.persist();
        return slot.id;
    }

    @Transactional
    long createAdminUser(String email) {
        User admin = new User();
        admin.email        = email;
        admin.firstName    = "Admin";
        admin.lastName     = "TEST";
        admin.passwordHash = "x";
        admin.activated    = true;
        admin.role         = UserRole.ADMIN;
        admin.roles        = java.util.Set.of(UserRole.ADMIN);
        admin.persist();
        return admin.id;
    }

    @Transactional
    long createDiver(String email) {
        User diver = new User();
        diver.email        = email;
        diver.firstName    = "Diver";
        diver.lastName     = "TEST";
        diver.passwordHash = "x";
        diver.activated    = true;
        diver.role         = UserRole.DIVER;
        diver.roles        = java.util.Set.of(UserRole.DIVER);
        diver.persist();
        return diver.id;
    }

    @Transactional
    void cleanupUser(String email) {
        User u = User.findByEmail(email);
        if (u != null) {
            DiveSlot.update("createdBy = null WHERE createdBy = ?1", u);
            u.delete();
        }
    }

    @Transactional
    void cleanupSlot(Long slotId) {
        DiveSlot slot = DiveSlot.findById(slotId);
        if (slot != null) {
            slot.delete();
        }
    }

    @Transactional
    void setRestrictedSlotConfig(String slotTypes, String clubs, String allowedEmails) {
        upsertConfig("slot.restricted.types", slotTypes);
        upsertConfig("slot.restricted.clubs", clubs);
        upsertConfig("slot.restricted.allowed.emails", allowedEmails);
    }

    @Transactional
    void upsertConfig(String key, String value) {
        AppConfigEntry entry = AppConfigEntry.findByKey(key);
        if (entry == null) {
            entry = new AppConfigEntry();
            entry.configKey = key;
        }
        entry.configValue = value;
        entry.persist();
    }

    /* ── Accès public ── */

    @Test
    void getSlotsByDate_shouldReturn200_withoutAuthentication() {
        given()
                .queryParam("date", "2099-06-15")
                .when().get("/api/slots")
                .then()
                .statusCode(200)
                .body("$", instanceOf(java.util.List.class));
    }

    @Test
    void getSlotsByWeek_shouldReturn200_withoutAuthentication() {
        given()
                .queryParam("from", "2099-06-10")
                .when().get("/api/slots/week")
                .then()
                .statusCode(200)
                .body("$", instanceOf(java.util.List.class));
    }

    @Test
    void getSlotsByMonth_shouldReturn200_withoutAuthentication() {
        given()
                .queryParam("year", "2099")
                .queryParam("month", "6")
                .when().get("/api/slots/month")
                .then()
                .statusCode(200)
                .body("$", instanceOf(java.util.List.class));
    }

    @Test
    void getSlotById_shouldReturn404_whenNotFound() {
        given()
                .when().get("/api/slots/99999")
                .then()
                .statusCode(404);
    }

    @Test
    @TestSecurity(user = "creator_contact@test.com", roles = {"DIVE_DIRECTOR"})
    void getCreatorContact_shouldReturnProfileEmailAndPhone_forDiveDirector() {
        long slotId = createSlotWithCreator("creator_contact@test.com", "0612345678");
        try {
            given()
                    .when().get("/api/slots/" + slotId + "/creator-contact")
                    .then()
                    .statusCode(200)
                    .body("email", equalTo("creator_contact@test.com"))
                    .body("phone", equalTo("0612345678"));
        } finally {
            cleanupSlot(slotId);
            cleanupUser("creator_contact@test.com");
        }
    }

    @Test
    @TestSecurity(user = "admin_contact@test.com", roles = {"ADMIN"})
    void getCreatorContact_shouldReturnProfileEmailAndPhone_forAdmin() {
        long slotId = createSlotWithCreator("creator_admin_contact@test.com", "0612345678");
        try {
            given()
                    .when().get("/api/slots/" + slotId + "/creator-contact")
                    .then()
                    .statusCode(200)
                    .body("email", equalTo("creator_admin_contact@test.com"))
                    .body("phone", equalTo("0612345678"));
        } finally {
            cleanupSlot(slotId);
            cleanupUser("creator_admin_contact@test.com");
        }
    }

    @Test
    @TestSecurity(user = "viewer_contact@test.com", roles = {"DIVE_DIRECTOR"})
    void getCreatorContact_shouldLeavePhoneNull_whenNotInProfile() {
        long slotId = createSlotWithCreator("creator_no_phone@test.com", null);
        try {
            given()
                    .when().get("/api/slots/" + slotId + "/creator-contact")
                    .then()
                    .statusCode(200)
                    .body("email", equalTo("creator_no_phone@test.com"))
                    .body("phone", nullValue());
        } finally {
            cleanupSlot(slotId);
            cleanupUser("creator_no_phone@test.com");
        }
    }

    @Test
    @TestSecurity(user = "viewer_blank_phone@test.com", roles = {"DIVE_DIRECTOR"})
    void getCreatorContact_shouldLeavePhoneNull_whenProfilePhoneIsBlank() {
        long slotId = createSlotWithCreator("creator_blank_phone@test.com", " ");
        try {
            given()
                    .when().get("/api/slots/" + slotId + "/creator-contact")
                    .then()
                    .statusCode(200)
                    .body("email", equalTo("creator_blank_phone@test.com"))
                    .body("phone", nullValue());
        } finally {
            cleanupSlot(slotId);
            cleanupUser("creator_blank_phone@test.com");
        }
    }

    @Test
    @TestSecurity(user = "viewer_no_creator_contact@test.com", roles = {"DIVE_DIRECTOR"})
    void getCreatorContact_shouldReturnNullContacts_whenCreatorIsMissing() {
        long slotId = createSlotWithoutCreator();
        try {
            given()
                    .when().get("/api/slots/" + slotId + "/creator-contact")
                    .then()
                    .statusCode(200)
                    .body("email", nullValue())
                    .body("phone", nullValue());
        } finally {
            cleanupSlot(slotId);
        }
    }

    @Test
    void getCreatorContact_shouldNotExposeContactsPublicly() {
        long slotId = createSlotWithCreator("creator_public@test.com", "0612345678");
        try {
            given()
                    .when().get("/api/slots/" + slotId + "/creator-contact")
                    .then()
                    .statusCode(401);

            given()
                    .when().get("/api/slots/" + slotId)
                    .then()
                    .statusCode(200)
                    .body("$", not(hasKey("creatorEmail")))
                    .body("$", not(hasKey("creatorPhone")));
        } finally {
            cleanupSlot(slotId);
            cleanupUser("creator_public@test.com");
        }
    }

    @Test
    @TestSecurity(user = "diver_contact@test.com", roles = {"DIVER"})
    void getCreatorContact_shouldReturn403_forDiver() {
        long slotId = createSlotWithCreator("creator_forbidden@test.com", "0612345678");
        try {
            given()
                    .when().get("/api/slots/" + slotId + "/creator-contact")
                    .then()
                    .statusCode(403);
        } finally {
            cleanupSlot(slotId);
            cleanupUser("creator_forbidden@test.com");
        }
    }

    /* ── Création de créneau ── */

    @Test
    @TestSecurity(user = "diver@test.com", roles = {"DIVER"})
    void createSlot_shouldReturn403_whenRoleIsDiver() {
        given()
                .contentType(ContentType.JSON)
                .body("""
                      {"slotDate":"2099-07-01","startTime":"09:00","endTime":"12:00",
                       "diverCount":5,"title":"Sortie test","slotType":"Club - Plongée"}
                      """)
                .when().post("/api/slots")
                .then()
                .statusCode(403);
    }

    @Test
    @TestSecurity(user = "dp_restricted_notallowed@test.com", roles = {"DIVE_DIRECTOR"})
    void createSlot_shouldReturn403_whenTypeRestrictedAndDpNotAllowed() {
        createDiveDirector("dp_restricted_notallowed@test.com", "NOALLOW");
        setRestrictedSlotConfig("CODEP - Plongée", "", "allowed@test.com");
        try {
            given()
                    .contentType(ContentType.JSON)
                    .body("""
                          {"slotDate":"2099-07-01","startTime":"09:00","endTime":"12:00",
                           "diverCount":5,"title":"Sortie test","slotType":"CODEP - Plongée"}
                          """)
                    .when().post("/api/slots")
                    .then()
                    .statusCode(403);
        } finally {
            cleanupUser("dp_restricted_notallowed@test.com");
            setRestrictedSlotConfig("", "", "");
        }
    }

    @Test
    @TestSecurity(user = "dp_restricted_no_allowed@test.com", roles = {"DIVE_DIRECTOR"})
    void createSlot_shouldReturn403_whenTypeRestrictedAndNoAllowedEmailsConfigured() {
        createDiveDirector("dp_restricted_no_allowed@test.com", "NOEMAIL");
        setRestrictedSlotConfig("CODEP - Plongée", "", "");
        try {
            given()
                    .contentType(ContentType.JSON)
                    .body("""
                          {"slotDate":"2099-07-01","startTime":"09:00","endTime":"12:00",
                           "diverCount":5,"title":"Sortie test","slotType":"CODEP - Plongée"}
                          """)
                    .when().post("/api/slots")
                    .then()
                    .statusCode(403);
        } finally {
            cleanupUser("dp_restricted_no_allowed@test.com");
            setRestrictedSlotConfig("", "", "");
        }
    }

    @Test
    @TestSecurity(user = "dp_restricted_allowed@test.com", roles = {"DIVE_DIRECTOR"})
    void createSlot_shouldReturn201_whenTypeRestrictedAndDpAllowed() {
        createDiveDirector("dp_restricted_allowed@test.com", "ALLOW");
        setRestrictedSlotConfig("CODEP - Plongée", "", "dp_restricted_allowed@test.com");
        Long slotId = null;
        try {
            var response = given()
                    .contentType(ContentType.JSON)
                    .body("""
                          {"slotDate":"2099-07-01","startTime":"09:00","endTime":"12:00",
                           "diverCount":5,"title":"Sortie test","slotType":"CODEP - Plongée"}
                          """)
                    .when().post("/api/slots")
                    .then()
                    .statusCode(201)
                    .extract().body().jsonPath().getLong("slots[0].id");
            slotId = response;
        } finally {
            if (slotId != null) cleanupSlot(slotId);
            cleanupUser("dp_restricted_allowed@test.com");
            setRestrictedSlotConfig("", "", "");
        }
    }

    @Test
    @TestSecurity(user = "dp_restricted_club_notallowed@test.com", roles = {"DIVE_DIRECTOR"})
    void createSlot_shouldReturn403_whenClubRestrictedAndDpNotAllowed() {
        createDiveDirector("dp_restricted_club_notallowed@test.com", "NOCLUB");
        setRestrictedSlotConfig("", "CODEP - Plongée", "allowed@test.com");
        try {
            given()
                    .contentType(ContentType.JSON)
                    .body("""
                          {"slotDate":"2099-07-01","startTime":"09:00","endTime":"12:00",
                           "diverCount":5,"title":"Sortie test","club":"CODEP - Plongée"}
                          """)
                    .when().post("/api/slots")
                    .then()
                    .statusCode(403);
        } finally {
            cleanupUser("dp_restricted_club_notallowed@test.com");
            setRestrictedSlotConfig("", "", "");
        }
    }

    @Test
    @TestSecurity(user = "dp_restricted_club_allowed@test.com", roles = {"DIVE_DIRECTOR"})
    void createSlot_shouldReturn201_whenClubRestrictedAndDpAllowed() {
        createDiveDirector("dp_restricted_club_allowed@test.com", "ALLOWCLUB");
        setRestrictedSlotConfig("", "CODEP - Plongée", "dp_restricted_club_allowed@test.com");
        Long slotId = null;
        try {
            var response = given()
                    .contentType(ContentType.JSON)
                    .body("""
                          {"slotDate":"2099-07-01","startTime":"09:00","endTime":"12:00",
                           "diverCount":5,"title":"Sortie test","club":"CODEP - Plongée"}
                          """)
                    .when().post("/api/slots")
                    .then()
                    .statusCode(201)
                    .extract().body().jsonPath().getLong("slots[0].id");
            slotId = response;
        } finally {
            if (slotId != null) cleanupSlot(slotId);
            cleanupUser("dp_restricted_club_allowed@test.com");
            setRestrictedSlotConfig("", "", "");
        }
    }

    @Test
    void createSlot_shouldReturn401_withoutAuthentication() {
        given()
                .contentType(ContentType.JSON)
                .body("""
                      {"slotDate":"2099-07-01","startTime":"09:00","endTime":"12:00",
                       "diverCount":5,"title":"Sortie test","slotType":"Club - Plongée"}
                      """)
                .when().post("/api/slots")
                .then()
                .statusCode(401);
    }

    @Test
    void deleteSlot_shouldReturn401_withoutAuthentication() {
        given()
                .when().delete("/api/slots/1")
                .then()
                .statusCode(401);
    }

    /* ── Modification d'un créneau ── */

    @Test
    void updateSlotInfo_shouldReturn401_withoutAuthentication() {
        given()
                .contentType(ContentType.JSON)
                .body("{\"slotDate\":\"2099-08-01\",\"startTime\":\"10:00\",\"endTime\":\"13:00\"}")
                .when().patch("/api/slots/1/info")
                .then()
                .statusCode(401);
    }

    @Test
    @TestSecurity(user = "diver@test.com", roles = {"DIVER"})
    void updateSlotInfo_shouldReturn403_whenRoleIsDiver() {
        given()
                .contentType(ContentType.JSON)
                .body("{\"slotDate\":\"2099-08-01\",\"startTime\":\"10:00\",\"endTime\":\"13:00\"}")
                .when().patch("/api/slots/1/info")
                .then()
                .statusCode(403);
    }

    /* ── Création pour le compte d'un autre DP (createdByUserId) ── */

    @Test
    @TestSecurity(user = "admin_proxy1@test.com", roles = {"ADMIN"})
    void createSlot_asAdmin_withValidDpId_shouldReturn201AndAttributeSlotToDp() {
        createAdminUser("admin_proxy1@test.com");
        long dpId = createDiveDirector("dp_proxy_t1@test.com", "TARGET1");
        try {
            given()
                    .contentType(ContentType.JSON)
                    .body("""
                          {"slotDate":"2099-08-01","startTime":"09:00","endTime":"12:00",
                           "diverCount":6,"createdByUserId":%d}
                          """.formatted(dpId))
                    .when().post("/api/slots")
                    .then()
                    .statusCode(201)
                    .body("slots[0].createdByName", equalTo("DP TARGET1"));
        } finally {
            cleanupUser("dp_proxy_t1@test.com");
            cleanupUser("admin_proxy1@test.com");
        }
    }

    @Test
    @TestSecurity(user = "dp_noproxy@test.com", roles = {"DIVE_DIRECTOR"})
    void createSlot_asDiveDirector_withCreatedByUserId_shouldIgnoreFieldAndUseOwnAccount() {
        // Un DIVE_DIRECTOR ne peut pas créer pour le compte d'autrui — le champ est ignoré
        createDiveDirector("dp_noproxy@test.com", "NOPROXY");
        long dpOtherId = createDiveDirector("dp_proxy_other@test.com", "OTHER");
        try {
            given()
                    .contentType(ContentType.JSON)
                    .body("""
                          {"slotDate":"2099-08-02","startTime":"09:00","endTime":"12:00",
                           "diverCount":4,"createdByUserId":%d}
                          """.formatted(dpOtherId))
                    .when().post("/api/slots")
                    .then()
                    .statusCode(201)
                    // Le créneau doit être créé pour dp_noproxy (lui-même), pas dp_proxy_other
                    .body("slots[0].createdByName", equalTo("DP NOPROXY"));
        } finally {
            cleanupUser("dp_proxy_other@test.com");
            cleanupUser("dp_noproxy@test.com");
        }
    }

    @Test
    @TestSecurity(user = "admin_proxy2@test.com", roles = {"ADMIN"})
    void createSlot_asAdmin_withNonExistentDpId_shouldReturn404() {
        createAdminUser("admin_proxy2@test.com");
        try {
            given()
                    .contentType(ContentType.JSON)
                    .body("""
                          {"slotDate":"2099-09-01","startTime":"09:00","endTime":"12:00",
                           "diverCount":5,"createdByUserId":999999}
                          """)
                    .when().post("/api/slots")
                    .then()
                    .statusCode(404);
        } finally {
            cleanupUser("admin_proxy2@test.com");
        }
    }

    @Test
    @TestSecurity(user = "admin_proxy3@test.com", roles = {"ADMIN"})
    void createSlot_asAdmin_withNonDpUserId_shouldReturn400() {
        createAdminUser("admin_proxy3@test.com");
        long diverId = createDiver("diver_proxy_t3@test.com");
        try {
            given()
                    .contentType(ContentType.JSON)
                    .body("""
                          {"slotDate":"2099-09-02","startTime":"09:00","endTime":"12:00",
                           "diverCount":5,"createdByUserId":%d}
                          """.formatted(diverId))
                    .when().post("/api/slots")
                    .then()
                    .statusCode(400);
        } finally {
            cleanupUser("diver_proxy_t3@test.com");
            cleanupUser("admin_proxy3@test.com");
        }
    }

    // ── Ajout à l'agenda (.ics) ──────────────────────────────────────────────

    @Transactional
    DiveSlot createSlotForIcs() {
        DiveSlot slot = new DiveSlot();
        slot.slotDate   = java.time.LocalDate.of(2099, 7, 15);
        slot.startTime  = java.time.LocalTime.of(9, 0);
        slot.endTime    = java.time.LocalTime.of(12, 0);
        slot.diverCount = 6;
        slot.title      = "Sortie ICS";
        slot.notes      = "Notes de test";
        slot.club       = "Club Test";
        slot.persist();
        return slot;
    }

    @Transactional
    void deleteSlotById(Long id) {
        DiveSlot s = DiveSlot.findById(id);
        if (s != null) s.delete();
    }

    @Test
    void getCalendarIcs_shouldReturn200_withoutAuthentication() {
        DiveSlot slot = createSlotForIcs();
        try {
            given()
                .when().get("/api/slots/{id}/ics", slot.id)
                .then()
                .statusCode(200)
                .contentType(org.hamcrest.Matchers.containsString("text/calendar"))
                .body(org.hamcrest.Matchers.containsString("BEGIN:VCALENDAR"))
                .body(org.hamcrest.Matchers.containsString("BEGIN:VEVENT"))
                .body(org.hamcrest.Matchers.containsString("END:VEVENT"))
                .body(org.hamcrest.Matchers.containsString("SUMMARY:Sortie ICS"))
                .body(org.hamcrest.Matchers.containsString("DTSTART;TZID=Europe/Paris:20990715T090000"))
                .body(org.hamcrest.Matchers.containsString("DTEND;TZID=Europe/Paris:20990715T120000"))
                .body(org.hamcrest.Matchers.containsString("LOCATION:Club Test"))
                .body(org.hamcrest.Matchers.containsString("DESCRIPTION:Notes de test"));
        } finally {
            deleteSlotById(slot.id);
        }
    }

    @Transactional
    DiveSlot createSlotForIcsNoTitle() {
        DiveSlot slot = new DiveSlot();
        slot.slotDate   = java.time.LocalDate.of(2099, 7, 16);
        slot.startTime  = java.time.LocalTime.of(9, 0);
        slot.endTime    = java.time.LocalTime.of(12, 0);
        slot.diverCount = 6;
        slot.title      = null;
        slot.persist();
        return slot;
    }

    @Test
    void getCalendarIcs_shouldReturn200_withDefaultTitle_whenTitleIsNull() {
        DiveSlot slot = createSlotForIcsNoTitle();
        try {
            given()
                .when().get("/api/slots/{id}/ics", slot.id)
                .then()
                .statusCode(200)
                .body(org.hamcrest.Matchers.containsString("SUMMARY:Plongée"));
        } finally {
            deleteSlotById(slot.id);
        }
    }

    @Test
    void getCalendarIcs_shouldReturn404_whenSlotNotFound() {
        given()
            .when().get("/api/slots/999999/ics")
            .then()
            .statusCode(404);
    }

    @Test
    void getCalendarIcs_shouldContainContentDispositionHeader() {
        DiveSlot slot = createSlotForIcs();
        try {
            given()
                .when().get("/api/slots/{id}/ics", slot.id)
                .then()
                .statusCode(200)
                .header("Content-Disposition",
                        org.hamcrest.Matchers.allOf(
                            org.hamcrest.Matchers.containsString("inline"),
                            org.hamcrest.Matchers.containsString("creneau-2099-07-15.ics")));
        } finally {
            deleteSlotById(slot.id);
        }
    }

    @Test
    @TestSecurity(user = "diver_ics@test.com", roles = {"DIVER"})
    void getCalendarIcs_shouldReturn200_whenAuthenticatedAsDiver() {
        DiveSlot slot = createSlotForIcs();
        try {
            given()
                .when().get("/api/slots/{id}/ics", slot.id)
                .then()
                .statusCode(200)
                .body(org.hamcrest.Matchers.containsString("BEGIN:VCALENDAR"));
        } finally {
            deleteSlotById(slot.id);
        }
    }
}
