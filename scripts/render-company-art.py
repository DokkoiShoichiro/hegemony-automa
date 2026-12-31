"""Render illustration-only crops from the three user-provided company PDFs.
Usage: python3 scripts/render-company-art.py PATH_TO_PDF_DIRECTORY
Requires PyMuPDF and Pillow for PDF rendering and WebP encoding.
Printed prices, production values and worker requirements are deliberately excluded.
"""
import hashlib
import json
import sys
from pathlib import Path
import fitz

ROOT = Path(__file__).resolve().parent.parent
SOURCES = {
    'capitalist': ('2-capitalist_company.pdf', [
        'cc_fashion_company','cc_car_manufacturer','cc_electronics_auto','cc_shopping_mall_pool',
        'cc_hotel','cc_stadium','cc_shopping_mall_init','cc_vegetable_farm','cc_fast_food',
        'cc_grain_farm_auto','cc_fish_farm','cc_dairy_farm_auto','cc_supermarket_pool',
        'cc_supermarket_init','cc_medical_consortium','cc_pharmaceutical','cc_clinic_init',
        'cc_hospital','cc_clinic_pool','cc_tech_institute','cc_college_pool','cc_university',
        'cc_vocational_school','cc_college_init','cc_tv_station','cc_publishing_house',
        'cc_radio_station','cc_lobbying_firm']),
    'middle': ('1-middle_company.pdf', [
        'mc_convenience_store_init','mc_fast_food_restaurant','mc_convenience_store_pool',
        'mc_organic_farm','mc_jewelry_store','mc_game_shop','mc_electronics_store','mc_pharmacy',
        'mc_doctors_office','mc_medical_lab','mc_training_center','mc_tutoring_agency',
        'mc_private_school','mc_ad_agency','mc_local_newspaper','mc_local_radio_station']),
    'state': ('3-state_company.pdf', [
        'state_public_university_init','state_public_university_pool','state_technical_university',
        'state_local_tv_init','state_local_tv_pool','state_national_broadcaster',
        'state_public_hospital_init','state_public_hospital_pool','state_university_hospital'])
}
ALIASES = {
    'mc_doctors_office_init':'mc_doctors_office',
    'state_technical_university_init3':'state_technical_university',
    'state_national_broadcaster_init3':'state_national_broadcaster',
    'state_university_hospital_init3':'state_university_hospital',
}

def main():
    source_dir = Path(sys.argv[1])
    target = ROOT / 'dist/company-art'
    target.mkdir(exist_ok=True)
    records, sources = {}, {}
    for role, (filename, ids) in SOURCES.items():
        source = source_dir / filename
        document = fitz.open(source)
        if len(document) != len(ids):
            raise ValueError(f'{filename}: expected {len(ids)} pages, found {len(document)}')
        sources[role] = {'file': filename, 'sha256': hashlib.sha256(source.read_bytes()).hexdigest()}
        for index, company_id in enumerate(ids):
            page = document[index]
            width, height = page.rect.width, page.rect.height
            # Retain the photograph, excluding its printed price in the upper right.
            # Recompose PDF clips; the empty corner is covered by the live cost badge.
            crop = fitz.Rect(width * .025, height * .025, width * .975, height * .475)
            plate = fitz.open()
            image_page = plate.new_page(width=crop.width, height=crop.height)
            for part in [fitz.Rect(crop.x0, crop.y0, width * .65, crop.y1),
                         fitz.Rect(width * .65, height * .17, crop.x1, crop.y1)]:
                destination = fitz.Rect(part.x0-crop.x0, part.y0-crop.y0,
                                        part.x1-crop.x0, part.y1-crop.y0)
                image_page.show_pdf_page(destination, document, index, clip=part)
            pixmap = image_page.get_pixmap(matrix=fitz.Matrix(1.3, 1.3), alpha=False)
            pixmap.pil_save(target / f'{company_id}.webp', format='WEBP', quality=86)
            plate.close()
            records[company_id] = {'source': role, 'page': index + 1, 'file': f'{company_id}.webp',
                                   'crop': [.025, .025, .975, .475],
                                   'excludedPrice': [.65, .025, .975, .17]}
    for alias, original in ALIASES.items():
        records[alias] = {**records[original], 'aliasOf': original}
    (target / 'sources.json').write_text(json.dumps({'sources': sources, 'cards': records}, ensure_ascii=False, indent=2) + '\n')
    mapping = {key: value['file'] for key, value in records.items()}
    (ROOT / 'dist/company-art.js').write_text('globalThis.CompanyArt=' + json.dumps(mapping, separators=(',', ':')) + ';\n')
    print(f'Rendered {sum(len(x[1]) for x in SOURCES.values())} illustrations; {len(records)} company mappings')

if __name__ == '__main__':
    main()
