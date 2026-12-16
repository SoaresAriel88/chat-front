type AvatarProps = {
  name: string;
  status?: 'online' | 'offline' | 'away';
  imageUrl?: string | null;
};

export function Avatar({ name, status, imageUrl }: AvatarProps) {
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="avatar-wrapper">
      <div className="avatar">
        {imageUrl ? (
          <img src={imageUrl} alt={name} />
        ) : (
          initials
        )}
      </div>
      {status && <span className={`status-dot ${status}`} />}
    </div>
  );
}
