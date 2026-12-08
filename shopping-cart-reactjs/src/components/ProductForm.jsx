import { useState } from 'react';

function ProductForm({ onProductSubmit, disabled = false, isSubmitting = false }) {
  const [productId, setProductId] = useState('');
  const [productName, setProductName] = useState('');
  const [price, setPrice] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(event) {
    event.preventDefault();

    if (disabled || isSubmitting) {
      return;
    }

    if (!productId.trim()) {
      setError('Product ID is required.');
      return;
    }

    const numericPrice = Number(price);

    if (!price.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError('Valid unit price is required.');
      return;
    }

    setError('');

    onProductSubmit({
      id: productId,
      name: productName,
      price,
    });
  }

  return (
    <section className='product-form' aria-labelledby='product-heading'>
      <div className='panel-heading'>
        <div>
          <p className='eyebrow'>02 / Build your cart</p>
          <h2 id='product-heading'>Add a product</h2>
        </div>
      </div>
      <p className='section-description'>Add one unit, then see your receipt update.</p>

      <form onSubmit={handleSubmit} aria-busy={isSubmitting}>
        <div className='form-field'>
          <label htmlFor='product-id'>Product ID</label>
          <input
            id='product-id'
            type='text'
            placeholder='e.g. cornflakes-500g'
            aria-describedby='product-id-help'
            value={productId}
            onChange={(event) => setProductId(event.target.value)}
            disabled={disabled || isSubmitting}
            required
          />
          <p id='product-id-help' className='field-help'>A unique product code, such as a SKU.</p>
        </div>

        <div className='form-field'>
          <label htmlFor='product-name'>Product name</label>
          <input
            id='product-name'
            type='text'
            placeholder='e.g. Cornflakes'
            value={productName}
            onChange={(event) => setProductName(event.target.value)}
            disabled={disabled || isSubmitting}
            required
          />
        </div>

        <div className='form-field'>
          <label htmlFor='product-price'>Unit price (£)</label>
          <input
            id='product-price'
            type='number'
            placeholder='2.50'
            min='0'
            step='any'
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            disabled={disabled || isSubmitting}
            required
          />
        </div>

        {error && <p className='notice notice-error' role='alert'>{error}</p>}
        <button className='button-primary button-full' type='submit' disabled={disabled || isSubmitting}>
          {isSubmitting ? 'Adding product…' : 'Add one unit'}
        </button>
      </form>
    </section>
  );
}

export default ProductForm;
