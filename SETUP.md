# Brzi vodič za postavljanje

## Korak 1: Instaliraj ovisnosti

```bash
npm install
```

## Korak 2: Postavi Supabase

1. Idite na [supabase.com](https://supabase.com) i kreirajte novi projekt
2. Kada je vaš projekt spreman, idite na SQL Editor
3. Kopirajte i zalijepite sadržaj datoteke `supabase-setup.sql` u SQL Editor
4. Pokrenite SQL skriptu za kreiranje tablice opreme
5. Pokrenite migracije za autentifikaciju:
   - Pokrenite `supabase/migrations/20251230100000_create_user_profiles.sql` za kreiranje tablice korisnika i RLS politika

## Korak 3: Dobijte Supabase vjerodajnice

1. U vašem Supabase projektu, idite na **Settings** → **API**
2. Kopirajte vaš **Project URL** (izgleda kao: `https://xxxxx.supabase.co`)
3. Kopirajte vaš **anon/public key** (dugi niz pod "Project API keys")

## Korak 4: Kreiraj datoteku okruženja

Kreirajte datoteku imena `.env.local` u korijenskom direktoriju s:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

Zamijenite vrijednosti s vašim stvarnim Supabase vjerodajnicama.

## Korak 5: Pokreni development server

```bash
npm run dev
```

Otvorite [http://localhost:3000](http://localhost:3000) u vašem pregledniku. Bit ćete preusmjereni na stranicu za prijavu.

## Korak 6: Kreirajte korisnički račun i postavite admina

1. Kliknite na "Registrirajte se" i kreirajte novi račun
2. Nakon registracije, prijavite se s novim računom
3. Za postavljanje korisnika kao admina, imate nekoliko opcija:

   **Opcija A: Postavite prvog korisnika (najstariji) kao admina**
   - Idite u Supabase SQL Editor
   - Pokrenite skriptu iz `supabase/migrations/20251230100002_set_first_user_as_admin.sql`
   - Ova skripta automatski postavlja prvog korisnika (po datumu registracije) kao admina

   **Opcija B: Postavite specifičnog korisnika po emailu**
   ```sql
   UPDATE user_profiles
   SET role = 'admin'
   WHERE email = 'vas@email.com';
   ```
   (Zamijenite 'vas@email.com' s email adresom vašeg računa)

   **Opcija C: Postavite specifičnog korisnika po ID-u**
   ```sql
   UPDATE user_profiles
   SET role = 'admin'
   WHERE id = 'user-uuid-here';
   ```

4. Nakon što ste postavili admina, možete upravljati ulogama korisnika kroz aplikaciju:
   - Kao admin, kliknite na "Upravljanje korisnicima" u gornjem desnom kutu
   - Na stranici za upravljanje možete promijeniti uloge svih korisnika

## Autentifikacija i dozvole

- **Admin korisnici**: Mogu dodavati, uređivati i brisati opremu
- **Obični korisnici**: Mogu samo pregledavati opremu (read-only)

## Rješavanje problema

- **"Missing Supabase environment variables"**: Provjerite postoji li vaša `.env.local` datoteka i ima li ispravna imena varijabli
- **Greške baze podataka**: Provjerite jeste li pokrenuli sve SQL skripte u vašem Supabase projektu
- **Problemi s povezivanjem**: Provjerite vaš Supabase project URL i API ključ
- **Greške autentifikacije**: Provjerite jeste li pokrenuli migraciju za `user_profiles` tablicu

