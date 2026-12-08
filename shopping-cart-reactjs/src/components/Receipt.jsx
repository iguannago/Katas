const currency = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 20,
});

function Receipt({ cartId, receipt, isLoading, error, onRefresh, disabled }) {
  return (
    <section className='panel receipt-panel' aria-labelledby='receipt-heading' aria-busy={isLoading}>
      <div className='panel-heading'>
        <div>
          <p className='eyebrow'>03 / The details</p>
          <h2 id='receipt-heading'>Receipt</h2>
        </div>
        <span className='currency-tag'>GBP</span>
      </div>

      <div className='receipt-toolbar'>
        <p>Products, savings and your final total.</p>
        <button className='button-secondary button-small' type='button' onClick={onRefresh} disabled={!cartId || disabled || isLoading}>
          {isLoading ? 'Loading receipt…' : 'Refresh receipt'}
        </button>
      </div>

      {error && <p className='notice notice-error' role='alert'>{error}</p>}

      {!receipt ? (
        <div className='receipt-empty'>
          <span className='receipt-illustration' aria-hidden='true'>
            <svg viewBox='0 0 72 88' fill='none'>
              <path d='M12 5h48v76l-6-4-6 4-6-4-6 4-6-4-6 4-6-4-6 4V5Z' />
              <path d='M24 25h24M24 36h16M24 50h24M24 61h10M44 61h4' />
            </svg>
          </span>
          <h3>{isLoading ? 'Updating your receipt…' : cartId ? 'Ready when you are' : 'Your receipt starts here'}</h3>
          <p>{isLoading ? 'Fetching the latest details from your cart.' : cartId ? 'Add a product or refresh to see what’s in your cart.' : 'Create a cart and add your first product. We’ll take care of the totals.'}</p>
        </div>
      ) : (
        <>
          {receipt.lines.length === 0 ? (
            <div className='receipt-empty receipt-empty-compact'>
              <h3>Your cart is empty.</h3>
              <p>Your next addition will appear right here.</p>
            </div>
          ) : (
            <div className='receipt-table-scroll' tabIndex={0} role='region' aria-label='Receipt items'>
              <table className='receipt-table'>
                <caption>Products in your cart</caption>
                <thead>
                  <tr>
                    <th scope='col'>Product</th>
                    <th scope='col'>Quantity</th>
                    <th scope='col'>Unit price</th>
                  </tr>
                </thead>
                <tbody>
                  {receipt.lines.map((line) => (
                    <tr key={line.product.id}>
                      <td>{line.product.name}</td>
                      <td><span className='quantity-badge'>{line.quantity}</span></td>
                      <td>{currency.format(line.product.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <dl className='receipt-totals'>
            <div><dt>Subtotal</dt><dd>{currency.format(receipt.subtotal)}</dd></div>
            <div className='discount-row'><dt>Discount</dt><dd>{currency.format(receipt.discount)}</dd></div>
            <div className='total-row'><dt>Total</dt><dd>{currency.format(receipt.total)}</dd></div>
          </dl>
          <p className='receipt-footnote'>Totals include any offers applied to your cart.</p>
        </>
      )}
    </section>
  );
}

export default Receipt;
