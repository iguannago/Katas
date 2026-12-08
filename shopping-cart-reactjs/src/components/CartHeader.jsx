function CartHeader({ title, description }) {
  return (
    <header className='page-header'>
      <div className='brand'>
        <span className='brand-mark' aria-hidden='true'>
          <svg viewBox='0 0 24 24' fill='none'>
            <path d='M4 8h16l-2 12H6L4 8ZM8 9V7a4 4 0 0 1 8 0v2' />
          </svg>
        </span>
        <span>Cart workspace</span>
      </div>
      <div className='page-intro'>
        <div>
          <p className='eyebrow'>A little order, a simpler shop</p>
          <h1>{title}</h1>
          <p className='page-description'>{description}</p>
        </div>
        <span className='header-note'>One product at a time.</span>
      </div>
    </header>
  );
}

export default CartHeader;
