import { useState, type FormEvent } from 'react';
import { authenticate } from '../api/petsitter';
import styles from '../screen.module.css';

interface Props {
    sitter: boolean;
    onLogin: (token: string, login: string) => void;
}

export function AuthForm({ sitter, onLogin }: Props) {
    const [register, setRegister] = useState(sitter);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const value = (name: string) => String(fields.get(name) ?? '');
        const credentials = { login: value('login'), password: value('password') };
        setBusy(true);
        setError('');
        try {
            const user = register ? {
                ...credentials,
                first_name: value('first_name'),
                last_name: value('last_name'),
                contacts: value('contacts'),
            } : credentials;
            const { accessToken } = await authenticate(user);
            onLogin(accessToken, credentials.login);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : 'Не удалось подключиться к сервису.');
        } finally {
            setBusy(false);
        }
    }

    return <section className={styles.card}>
        <h2>{register ? (sitter ? 'Регистрация ситтера' : 'Создать аккаунт') : 'Вход в PetSitter'}</h2>
        {register && sitter && <p>Создайте аккаунт, затем заполните объявление о своих услугах.</p>}
        <form onSubmit={submit}>
            <label>Логин<input name="login" autoComplete="username" required /></label>
            <label>Пароль<input name="password" type="password"
                autoComplete={register ? 'new-password' : 'current-password'} required /></label>
            {register && <>
                <label>Имя<input name="first_name" autoComplete="given-name" required /></label>
                <label>Фамилия<input name="last_name" autoComplete="family-name" required /></label>
                <label>Электронная почта
                    <input type="email" name="contacts" autoComplete="email" placeholder="name@example.com"
                        maxLength={255} required />
                </label>
            </>}
            {error && <p role="alert">{error}</p>}
            <button disabled={busy}>{busy ? 'Отправляем…' : register ? 'Создать аккаунт' : 'Войти'}</button>
        </form>
        <button type="button" className={styles.link} disabled={busy} onClick={() => {
            setRegister(!register);
            setError('');
        }}>{register ? 'Уже есть аккаунт? Войти' : 'Зарегистрироваться'}</button>
    </section>;
}
