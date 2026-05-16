
/**
 * Common medications database for autocomplete.
 * Curated list of the most commonly searched medications in Guatemala.
 */
const MEDICATIONS: string[] = [
    // Analgésicos / Antipiréticos
    'Acetaminofén', 'Paracetamol', 'Ibuprofeno', 'Naproxeno', 'Diclofenaco',
    'Aspirina', 'Ketorolaco', 'Meloxicam', 'Piroxicam', 'Celecoxib',
    'Tramadol', 'Dexketoprofeno',

    // Antibióticos
    'Amoxicilina', 'Azitromicina', 'Ciprofloxacino', 'Levofloxacino',
    'Metronidazol', 'Cefalexina', 'Ceftriaxona', 'Clindamicina',
    'Doxiciclina', 'Ampicilina', 'Claritromicina', 'Trimetoprima',
    'Sulfametoxazol', 'Eritromicina', 'Penicilina', 'Nitrofurantoína',

    // Antialérgicos / Antihistamínicos
    'Loratadina', 'Cetirizina', 'Desloratadina', 'Fexofenadina',
    'Difenhidramina', 'Clorfeniramina',

    // Gastrointestinales
    'Omeprazol', 'Esomeprazol', 'Lansoprazol', 'Ranitidina',
    'Metoclopramida', 'Domperidona', 'Loperamida', 'Bismuto',
    'Simeticona', 'Famotidina', 'Pantoprazol',

    // Antihipertensivos
    'Losartán', 'Enalapril', 'Amlodipino', 'Valsartán', 'Atenolol',
    'Metoprolol', 'Nifedipino', 'Lisinopril', 'Irbesartán', 'Captopril',
    'Hidroclorotiazida', 'Furosemida', 'Espironolactona',

    // Diabetes
    'Metformina', 'Glibenclamida', 'Insulina', 'Sitagliptina',
    'Pioglitazona', 'Glimepirida', 'Empagliflozina', 'Dapagliflozina',

    // Respiratorios
    'Salbutamol', 'Fluticasona', 'Budesonida', 'Montelukast',
    'Bromuro de Ipratropio', 'Ambroxol', 'Acetilcisteína', 'Dextrometorfano',
    'Guaifenesina', 'Pseudoefedrina',

    // Antiinflamatorios / Corticoides
    'Prednisona', 'Prednisolona', 'Dexametasona', 'Betametasona',
    'Hidrocortisona',

    // Vitaminas / Suplementos
    'Vitamina C', 'Vitamina D', 'Vitamina B12', 'Ácido Fólico',
    'Hierro', 'Calcio', 'Zinc', 'Magnesio', 'Omega 3',
    'Multivitamínico', 'Complejo B',

    // Antidepresivos / Ansiolíticos
    'Sertralina', 'Fluoxetina', 'Escitalopram', 'Clonazepam',
    'Alprazolam', 'Diazepam', 'Amitriptilina', 'Venlafaxina',
    'Duloxetina', 'Bupropión',

    // Anticonceptivos
    'Levonorgestrel', 'Etinilestradiol', 'Desogestrel',

    // Dermatológicos
    'Clotrimazol', 'Ketoconazol', 'Miconazol', 'Nistatina',
    'Aciclovir', 'Mupirocina', 'Neomicina', 'Bacitracina',

    // Oftalmológicos
    'Tobramicina', 'Cloranfenicol oftálmico', 'Lágrimas artificiales',

    // Antidiarreicos / Rehidratación
    'Sales de rehidratación', 'Suero oral', 'Pedialyte',

    // Antiparasitarios
    'Albendazol', 'Mebendazol', 'Ivermectina', 'Metronidazol',

    // Colesterol
    'Atorvastatina', 'Rosuvastatina', 'Simvastatina', 'Fenofibrato',

    // Marcas comunes Guatemala
    'Panadol', 'Tabcin', 'Advil', 'Tylenol', 'Bayer',
    'Sal de Andrews', 'Alka-Seltzer', 'Pepto-Bismol',
    'Vick VapoRub', 'Buscapina', 'Tempra', 'Motrin',
    'Cataflam', 'Voltaren', 'Nexium', 'Glucophage',
];

/**
 * Get medication suggestions for autocomplete.
 * Returns up to `limit` suggestions matching the input.
 */
export function getSuggestions(input: string, limit = 8): string[] {
    if (!input || input.length < 2) return [];

    const lower = input.toLowerCase().trim();

    // Score each medication by match quality
    const scored = MEDICATIONS
        .map(med => {
            const medLower = med.toLowerCase();
            let score = 0;

            // Exact start match = highest priority
            if (medLower.startsWith(lower)) score = 100;
            // Word starts with input
            else if (medLower.split(' ').some(w => w.startsWith(lower))) score = 80;
            // Contains the input
            else if (medLower.includes(lower)) score = 60;
            // Fuzzy: all chars present in order
            else {
                let idx = 0;
                for (const char of lower) {
                    const found = medLower.indexOf(char, idx);
                    if (found === -1) { score = 0; break; }
                    idx = found + 1;
                    score = 30;
                }
            }

            return { med, score };
        })
        .filter(item => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(item => item.med);

    return scored;
}
