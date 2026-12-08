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
    <section aria-labelledby='product-heading'>
      <h2 id='product-heading'>Product details</h2>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor='product-id'>Product ID</label>
          <input
            id='product-id'
            type='text'
            value={productId}
            onChange={(event) => setProductId(event.target.value)}
            disabled={disabled || isSubmitting}
            required
          />
        </div>

        <div>
          <label htmlFor='product-name'>Product name</label>
          <input
            id='product-name'
            type='text'
            value={productName}
            onChange={(event) => setProductName(event.target.value)}
            disabled={disabled || isSubmitting}
            required
          />
        </div>

        <div>
          <label htmlFor='product-price'>Unit price (£)</label>
          <input
            id='product-price'
            type='number'
            min='0'
            step='any'
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            disabled={disabled || isSubmitting}
            required
          />
        </div>

        {error && <p role='alert'>{error}</p>}
        <button type='submit' disabled={disabled || isSubmitting}>
          {isSubmitting ? 'Adding product…' : 'Add one unit'}
        </button>
      </form>
    </section>
  );
}

export default ProductForm;
