import { useEffect, useState, type FormEvent } from 'react';
import { getMySitterAdverts, publishSitterAdvert, type Animal } from '../api/petsitter';
import styles from '../screen.module.css';

const animals: { value: Animal; label: string }[] = [
    { value: 'DOG', label: 'Собаки' },
    { value: 'CAT', label: 'Кошки' },
    { value: 'OTHER', label: 'Другие питомцы' },
];

export function SitterProfile({ token }: { token: string }) {
    const [adverts, setAdverts] = useState<Awaited<ReturnType<typeof getMySitterAdverts>> | null>(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let active = true;
        getMySitterAdverts(token).then((items) => {
            if (active) {
                setAdverts(items);
            }
        }).catch(() => {
            if (active) {
                setError('Не удалось загрузить ваше объявление.');
            }
        });
        return () => { active = false; };
    }, [token, attempt]);

    async function publish(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const animalTypes = animals.filter(({ value }) => fields.has(value)).map(({ value }) => value);
        if (!animalTypes.length) {
            setError('Выберите хотя бы один вид питомца.');
            return;
        }
        const text = (name: string) => String(fields.get(name) ?? '').trim();
        const location = text('location');
        const title = text('title');
        const description = text('description');
        if (!location || !title || !description) {
            setError('Заполните город, заголовок и описание.');
            return;
        }
        const place = fields.get('place');
        setBusy(true);
        setError('');
        try {
            const result = await publishSitterAdvert(token, {
                advert: {
                    title, description, location,
                    animal_types: animalTypes,
                    attendance_in: place === 'in' || place === 'both',
                    attendance_out: place === 'out' || place === 'both',
                },
                is_vet: fields.has('vet'),
            });
            setAdverts([result]);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : 'Не удалось опубликовать объявление.');
        } finally {
            setBusy(false);
        }
    }

    const published = adverts?.[0];
    return <section className={styles.card}>
        <h2>Моё объявление ситтера</h2>
        {published && <>
            <p role="status">Объявление опубликовано</p>
            <article>
                <small>{published.advert.location}</small>
                <h3>{published.advert.title}</h3>
                <p>{published.advert.description}</p>
            </article>
        </>}
        {adverts === null && !error && <p role="status">Загружаем объявление…</p>}
        {adverts?.length === 0 && <form onSubmit={publish}>
            <label>Город<input name="location" autoComplete="address-level2" maxLength={255} required /></label>
            <label>Заголовок объявления<input name="title" maxLength={255} required /></label>
            <label>Расскажите о своих услугах<textarea name="description" rows={3} required /></label>
            <fieldset className={styles.choices}>
                <legend>С какими питомцами работаете?</legend>
                {animals.map(({ value, label }) => <label key={value}>
                    <input type="checkbox" name={value} /> {label}
                </label>)}
            </fieldset>
            <label>Где готовы присматривать?
                <select name="place">
                    <option value="in">У себя дома</option>
                    <option value="out">У владельца дома</option>
                    <option value="both">Оба варианта</option>
                </select>
            </label>
            <label className={styles.check}><input name="vet" type="checkbox" /> Я ветеринар</label>
            <button disabled={busy}>{busy ? 'Публикуем…' : 'Опубликовать объявление'}</button>
        </form>}
        {error && <p role="alert">{error}</p>}
        {adverts === null && error && <button className={styles.link} onClick={() => {
            setError('');
            setAttempt(attempt + 1);
        }}>Повторить загрузку</button>}
    </section>;
}
