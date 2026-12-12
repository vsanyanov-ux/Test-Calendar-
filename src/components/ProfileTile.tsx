import { useState } from 'react';
import { User } from 'lucide-react';
import {
  INTEREST_CATALOG,
  calculateAge,
  getZodiacSign,
  validateBirthDate,
} from '../lib/profile';
import type { InterestCategory, UserProfile } from '../types/portal';

interface ProfileTileProps {
  profile: UserProfile;
  onChangeProfile: (next: UserProfile) => void;
}

export function ProfileTile({ profile, onChangeProfile }: ProfileTileProps) {
  const [birthInput, setBirthInput] = useState(profile.birthDate);
  const [birthError, setBirthError] = useState<string | null>(null);

  const age = calculateAge(profile.birthDate);
  const zodiac = getZodiacSign(profile.birthDate);

  function handleNameChange(name: string) {
    onChangeProfile({
      ...profile,
      name,
      updatedAt: new Date().toISOString(),
    });
  }

  function handleBirthDateChange(value: string) {
    setBirthInput(value);
    const check = validateBirthDate(value);
    if (!check.valid) {
      setBirthError(check.error ?? 'Некорректная дата рождения.');
      return;
    }
    setBirthError(null);
    onChangeProfile({
      ...profile,
      birthDate: value,
      updatedAt: new Date().toISOString(),
    });
  }

  function handleToggleInterest(interestId: InterestCategory) {
    const exists = profile.interests.includes(interestId);
    const nextInterests = exists
      ? profile.interests.filter((id) => id !== interestId)
      : [...profile.interests, interestId];

    onChangeProfile({
      ...profile,
      interests: nextInterests,
      updatedAt: new Date().toISOString(),
    });
  }

  return (
    <section className="tile" aria-labelledby="profile-tile-title">
      <div className="tile-header">
        <h2 id="profile-tile-title" className="tile-title">
          <User size={18} aria-hidden="true" />
          Профиль и интересы
        </h2>
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="profile-name">
          Имя
        </label>
        <input
          id="profile-name"
          type="text"
          className="text-input"
          value={profile.name}
          onChange={(e) => handleNameChange(e.target.value)}
          placeholder="Как к вам обращаться"
        />
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="profile-birthdate">
          Дата рождения
        </label>
        <input
          id="profile-birthdate"
          type="date"
          className="text-input tabular-nums"
          value={birthInput}
          onChange={(e) => handleBirthDateChange(e.target.value)}
        />
        {birthError && (
          <p className="field-error" role="alert">
            {birthError}
          </p>
        )}
      </div>

      <div className="profile-facts">
        <div className="fact-box">
          <span className="fact-label">Возраст</span>
          <span className="fact-value tabular-nums">
            {age !== null ? `${age} лет` : 'Не указан'}
          </span>
        </div>
        <div className="fact-box">
          <span className="fact-label">Знак зодиака</span>
          <span className="fact-value">
            {zodiac ? `${zodiac.symbol} ${zodiac.nameRu}` : 'Не определён'}
          </span>
        </div>
      </div>

      <div className="field-group" style={{ marginBottom: 0 }}>
        <span className="field-label">Интересы для подбора новостей</span>
        <div className="interest-list">
          {INTEREST_CATALOG.map((item) => {
            const active = profile.interests.includes(item.id);
            return (
              <label
                key={item.id}
                className={`interest-option ${active ? 'is-active' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => handleToggleInterest(item.id)}
                />
                <span>
                  <strong>{item.label}</strong>
                  <span className="interest-desc">{item.description}</span>
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </section>
  );
}
