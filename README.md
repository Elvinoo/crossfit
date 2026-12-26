# Məşq dəftəri

Azərbaycan dilində CrossFit və funksional məşq tətbiqi. Hərəkət adları ingilis dilindədir.

## GitHub Pages

Nəşr mənbəyi `main` budağındakı `/docs` qovluğudur. Tətbiqin statik faylları həmin qovluqdadır və ayrıca paket quraşdırılması tələb olunmur.

Onlayn ilk açılışdan sonra Parametrlər bölməsində oflayn faylların hazır olduğunu yoxlamaq olar. Profil, fərdi proqramlar, aktiv məşq və nəticələr cari brauzerdə saxlanır. JSON ehtiyat nüsxəsini Parametrlər bölməsindən ixrac və idxal etmək olar.

## Məşq generatoru

Təlim tarixçəsinə, yükə, əzələ bölgüsünə, avadanlığa və mətn əmrinə əsaslanan yerli generator var. Server tərəfli AI və hesablar üzrə sinxronizasiya bu GitHub Pages buraxılışına daxil deyil. Rəsmi xarici proqramlar mənbə keçidləri kimi göstərilir.

## Test

`node --test tests/workouts.test.cjs`
