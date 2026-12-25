import { useState, type FormEvent } from 'react';
import { OrderForm } from './OrderForm';
import { searchSitters, type Animal, type Sitter } from '../api/petsitter';
import styles from '../screen.module.css';

interface Props {
    token: string;
    login: string;
    onOrders: () => void;
}

export function SitterSearch({ token, login, onOrders }: Props) {
    const [results, setResults] = useState<Awaited<ReturnType<typeof searchSitters>> | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const [selection, setSelection] = useState<Sitter | null>(null);
    const [animal, setAnimal] = useState<Animal>('DOG');
    const [city, setCity] = useState('');
    const [searchedAnimal, setSearchedAnimal] = useState<Animal>('DOG');

    async function search(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSearchedAnimal(animal);
        setBusy(true);
        setError('');
        setResults(null);
        try {
            setResults(await searchSitters(token, city, animal));
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : 'Не удалось загрузить объявления.');
        } finally {
            setBusy(false);
        }
    }

    if (selection) {
        return <OrderForm token={token} sitter={selection} animal={searchedAnimal}
            onBack={() => setSelection(null)} onOrders={onOrders} />;
    }

    return <section className={styles.card}>
        <h2>Поиск ситтера</h2>
        <form className={styles.filters} onSubmit={search}>
            <label>Кого доверите ситтеру?
                <select name="animal" value={animal} onChange={event => {
                    const value = event.target.value;
                    if (value === 'DOG' || value === 'CAT' || value === 'OTHER') {
                        setAnimal(value);
                    }
                }}>
                    <option value="DOG">Собаку</option>
                    <option value="CAT">Кошку</option>
                    <option value="OTHER">Другого питомца</option>
                </select>
            </label>
            <label>Город<input name="city" value={city} onChange={event => setCity(event.target.value)} autoComplete="address-level2" placeholder="Любой город" /></label>
            <button disabled={busy}>{busy ? 'Ищем…' : 'Найти ситтера'}</button>
        </form>
        {error && <p role="alert">{error}</p>}
        <div aria-live="polite">
            {results?.length === 0 && <p>Подходящих объявлений пока нет.</p>}
            {results?.map(({ advert, is_vet }) => <article key={advert.id}>
                <small>{advert.location}{is_vet && ' · Ветеринар'}</small>
                <h3>{advert.title}</h3>
                <p>{advert.user.first_name} {advert.user.last_name}</p>
                {advert.description !== advert.title && <p>{advert.description}</p>}
                {advert.user.login === login ? <small>Ваше объявление</small> :
                    <button className={styles.action} onClick={() => setSelection({ advert, is_vet })}>Оставить заявку</button>}
            </article>)}
        </div>
    </section>;
}
