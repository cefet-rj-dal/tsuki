import { getCardById } from "./gameData";
import { cardValue, computeKoiKoiScore } from "./scoring";

function cardsByIds(ids) {
    return ids.map((id) => getCardById(id));
}

describe("scoring (regras de referência Hanafuda Android)", () => {
    test("feb-tane vale 50 pontos assim como as cartas hikari", () => {
        expect(cardValue(getCardById("feb-tane"))).toBe(50);
        expect(cardValue(getCardById("jan-ko"))).toBe(50);
        expect(cardValue(getCardById("apr-tane"))).toBe(10);
        expect(cardValue(getCardById("jan-kasu-1"))).toBe(0);
    });

    test("apenas as 7 famílias válidas ganham 50 pontos e Novembro ganha 200", () => {
        // Matsu (Jan): 50 + 10 + 0 + 0 + 50 = 110
        const jan = computeKoiKoiScore(cardsByIds(["jan-ko", "jan-tan", "jan-kasu-1", "jan-kasu-2"]));
        expect(jan.score).toBe(110);
        expect(jan.yaku).toContain("Familia Matsu");

        // Novembro (Yanagi / Nizoro): 50 + 10 + 10 + 0 + 200 = 270
        const nov = computeKoiKoiScore(cardsByIds(["nov-ko", "nov-tane", "nov-tan", "nov-kasu"]));
        expect(nov.score).toBe(270);
        expect(nov.yaku).toContain("Nizoro Yanagi");

        // Maio, Junho, Julho e Setembro NÃO ganham bônus de 50 pontos
        for (const [month, ids] of [
            [5, ["may-tane", "may-tan", "may-kasu-1", "may-kasu-2"]],
            [6, ["jun-tane", "jun-tan", "jun-kasu-1", "jun-kasu-2"]],
            [7, ["jul-tane", "jul-tan", "jul-kasu-1", "jul-kasu-2"]],
            [9, ["sep-tane", "sep-tan", "sep-kasu-1", "sep-kasu-2"]],
        ]) {
            const res = computeKoiKoiScore(cardsByIds(ids));
            expect(res.score).toBe(20);
            expect(res.yaku).toEqual([]);
        }
    });

    test("Acatan usa apr-tan, may-tan, jul-tan (100 pts) e Cosan usa jan-tan, feb-tan, mar-tan (150 pts)", () => {
        const acatan = computeKoiKoiScore(cardsByIds(["apr-tan", "may-tan", "jul-tan"]));
        expect(acatan.score).toBe(130);
        expect(acatan.yaku).toEqual(["Acatan"]);

        const cosan = computeKoiKoiScore(cardsByIds(["jan-tan", "feb-tan", "mar-tan"]));
        expect(cosan.score).toBe(180);
        expect(cosan.yaku).toEqual(["Cosan"]);
    });

    test("Tepo vale 100 pts e acumula com Hanami (100) e Tsukimi (100)", () => {
        const tepo = computeKoiKoiScore(cardsByIds(["mar-ko", "aug-ko", "sep-tane"]));
        // Cartas: 50 + 50 + 10 = 110; Combos: Tepo (100) + Hanami (100) + Tsukimi (100) = 300
        expect(tepo.score).toBe(410);
        expect(tepo.yaku).toEqual(expect.arrayContaining(["Tepo", "Hanami I-Pai", "Tsukimi I-Pai"]));
    });

    test("Oozan usa jan-ko (50), feb-tane (50), mar-ko (50) + 150 = 300", () => {
        const oozan = computeKoiKoiScore(cardsByIds(["jan-ko", "feb-tane", "mar-ko"]));
        expect(oozan.score).toBe(300);
        expect(oozan.yaku).toEqual(["Oozan"]);
    });
});
