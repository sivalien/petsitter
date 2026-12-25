import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthForm } from './components/AuthForm';
import { Orders } from './components/Orders';
import { SitterProfile } from './components/SitterProfile';
import { SitterSearch } from './components/SitterSearch';
import styles from './screen.module.css';

const screens = {
    search: 'Поиск ситтера',
    customerOrders: 'Мои заявки',
    profile: 'Моё объявление ситтера',
    sitterOrders: 'Запросы на мои услуги',
};

function App() {
    const [session, setSession] = useState<{ token: string; login: string } | null>(null);
    const [sitter, setSitter] = useState(false);
    const [screen, setScreen] = useState<keyof typeof screens>('search');
    const sitterCabinet = screen === 'profile' || screen === 'sitterOrders';
    const cabinetTitle = sitterCabinet ? 'Кабинет ситтера' : 'Кабинет заказчика';
    function login(token: string, login: string) {
        setSession({ token, login });
        setScreen(sitter ? 'profile' : 'search');
    }

    function tab(key: keyof typeof screens) {
        return <button aria-current={screen === key ? 'page' : undefined}
            onClick={() => setScreen(key)}>{screens[key]}</button>;
    }

    return <>
        <header className={styles.header}>
            <strong><span aria-hidden="true">✳</span> PetSitter</strong>
            {session && <button className={styles.link} onClick={() => setSession(null)}>Выйти</button>}
        </header>
        <main className={styles.layout}>
            {session ? <>
                <div className={styles.intro}>
                    <h1>{cabinetTitle}</h1>
                    <button className={styles.switchCabinet} onClick={() => setScreen(sitterCabinet ? 'search' : 'profile')}>
                        {sitterCabinet ? 'В кабинет заказчика' : 'В кабинет ситтера'}
                    </button>
                </div>
                <nav aria-label={cabinetTitle} className={styles.nav}>
                    {sitterCabinet
                        ? <>{tab('profile')}{tab('sitterOrders')}</>
                        : <>{tab('search')}{tab('customerOrders')}</>}
                </nav>
                {screen === 'search' && <SitterSearch {...session}
                    onOrders={() => setScreen(current => current === 'search' ? 'customerOrders' : current)} />}
                {screen === 'profile' && <SitterProfile token={session.token} />}
                {(screen === 'customerOrders' || screen === 'sitterOrders') &&
                    <Orders key={screen} token={session.token} sitter={screen === 'sitterOrders'} />}
            </> : <>
                <div className={styles.intro}>
                    <h1>{sitter ? 'Станьте ситтером' : 'Найдите ситтера для питомца'}</h1>
                    <button className={styles.link} onClick={() => setSitter(!sitter)}>
                        {sitter ? 'Ищу ситтера для питомца' : 'Стать ситтером'}
                    </button>
                </div>
                <AuthForm key={String(sitter)} sitter={sitter} onLogin={login} />
            </>}
        </main>
    </>;
}

const root = document.getElementById('root');
if (root) {
    createRoot(root).render(<App />);
}
