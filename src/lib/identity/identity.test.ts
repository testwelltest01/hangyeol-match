import { describe, expect, it } from "vitest";
import { ageOn, checkVerified, MIN_AGE, parseBirthDate, profileDiff, toGender } from "./rules";

const NOW = new Date("2026-11-27T09:00:00Z");

describe("생년월일 읽기", () => {
  it("YYYY-MM-DD만 받는다", () => {
    expect(parseBirthDate("1996-03-09")).toEqual({ year: 1996, month: 3, day: 9 });
    expect(parseBirthDate("1996/03/09")).toBeNull();
    expect(parseBirthDate("19960309")).toBeNull();
    expect(parseBirthDate("1996-13-09")).toBeNull();
    expect(parseBirthDate(null)).toBeNull();
  });

  it("만 나이는 생일이 지났는지까지 본다", () => {
    expect(ageOn({ year: 2000, month: 11, day: 26 }, NOW)).toBe(26); // 어제 생일
    expect(ageOn({ year: 2000, month: 11, day: 28 }, NOW)).toBe(25); // 내일 생일
    expect(ageOn({ year: 2000, month: 11, day: 27 }, NOW)).toBe(26); // 오늘 생일
  });
});

describe("성별 맞추기", () => {
  it("MALE·FEMALE만 받는다", () => {
    expect(toGender("MALE")).toBe("male");
    expect(toGender("female")).toBe("female");
    expect(toGender("OTHER")).toBeNull();
    expect(toGender(undefined)).toBeNull();
  });
});

describe("인증 결과 확인", () => {
  const ok = { birthDate: "1996-03-09", gender: "MALE", ci: "a".repeat(88), isForeigner: false };

  it("다 있으면 받는다", () => {
    expect(checkVerified(ok, NOW)).toEqual({ ok: true, birthYear: 1996, gender: "male", ci: "a".repeat(88), foreigner: false });
  });

  it(`만 ${MIN_AGE}세가 안 되면 막는다`, () => {
    const res = checkVerified({ ...ok, birthDate: "2010-01-01" }, NOW);
    expect(res.ok).toBe(false);
  });

  it("CI가 없으면 받지 않는다 (반쯤 확인된 상태로 두면 재가입 제한이 헛돈다)", () => {
    expect(checkVerified({ ...ok, ci: null }, NOW).ok).toBe(false);
  });

  it("생년월일·성별이 빠지면 받지 않는다", () => {
    expect(checkVerified({ ...ok, birthDate: null }, NOW).ok).toBe(false);
    expect(checkVerified({ ...ok, gender: null }, NOW).ok).toBe(false);
  });

  it("외국인 여부는 그대로 담는다", () => {
    const res = checkVerified({ ...ok, isForeigner: true }, NOW);
    expect(res.ok && res.foreigner).toBe(true);
  });
});

describe("프로필과 다른지", () => {
  it("나이·성별이 다르면 알린다", () => {
    expect(profileDiff({ birthYear: 1995, gender: "male" }, { birthYear: 1996, gender: "male" })).toEqual({ birthYear: true, gender: false });
    expect(profileDiff({ birthYear: 1996, gender: "female" }, { birthYear: 1996, gender: "male" })).toEqual({ birthYear: false, gender: true });
  });

  it("프로필이 아직 없으면 다르다고 하지 않는다", () => {
    expect(profileDiff({ birthYear: null, gender: null }, { birthYear: 1996, gender: "male" })).toEqual({ birthYear: false, gender: false });
  });
});
