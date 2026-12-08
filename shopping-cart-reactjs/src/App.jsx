import CartHeader from './components/CartHeader.jsx';
import ProductForm from './components/ProductForm.jsx';
import './App.css';
import { useRef, useState } from 'react';
import { keycloak } from './auth/keycloak.js';
import { addProduct, createCart, getReceipt } from './api/cartApi.js';
import { useEffect } from 'react';
import { getErrorMessage } from './api/errorMessages.js';

function App({ initialAuthenticated }) {
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [productError, setProductError] = useState('');
  const [productSuccess, setProductSuccess] = useState('');
  const productSubmissionInFlight = useRef(false);

  const [signInError, setSignInError] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);

  const [cartId, setCartId] = useState(null);

  const [isCreatingCart, setIsCreatingCart] = useState(false);
  const [cartError, setCartError] = useState('');

  const [receipt, setReceipt] = useState(null);
  const [isLoadingReceipt, setIsLoadingReceipt] = useState(false);
  const [receiptError, setReceiptError] = useState('');

  async function handleProductSubmit(product) {
    if (!cartId || productSubmissionInFlight.current || isLoadingReceipt) {
      return;
    }

    productSubmissionInFlight.current = true;
    setIsAddingProduct(true);
    setProductError('');
    setProductSuccess('');
    let productAdded = false;

    try {
      await addProduct(cartId, product);
      productAdded = true;
      setProductSuccess('One unit added to your cart.');
      setReceipt(null);
      setReceiptError('');
      setIsLoadingReceipt(true);
      const updatedReceipt = await getReceipt(cartId);
      setReceipt(updatedReceipt);
    } catch (error) {
      if (productAdded) {
        setReceiptError(
          `The product was added, but the receipt could not be refreshed. ${getErrorMessage(error)} Use Refresh receipt to try again.`,
        );
      } else {
        setProductError(getErrorMessage(error));
      }
    } finally {
      setIsAddingProduct(false);
      setIsLoadingReceipt(false);
      productSubmissionInFlight.current = false;
    }
  }

  async function handleSignIn() {
    setSignInError('');
    setIsSigningIn(true);

    try {
      await keycloak.login({
        redirectUri: `${window.location.origin}/`,
      });
    } catch {
      setSignInError('Sign-in could not be started. Please try again.');
      setIsSigningIn(false);
    }
  }

  async function handleCreateCart() {
    setCartError('');
    setIsCreatingCart(true);

    try {
      const cart = await createCart();
      setCartId(cart.id);
    } catch (error) {
      setCartError(getErrorMessage(error));
    } finally {
      setIsCreatingCart(false);
    }
  }

  async function handleLoadReceipt() {
    if (!cartId || productSubmissionInFlight.current) {
      return;
    }

    setReceiptError('');
    setIsLoadingReceipt(true);

    try {
      const updatedReceipt = await getReceipt(cartId);
      setReceipt(updatedReceipt);
    } catch (error) {
      setReceiptError(getErrorMessage(error));
    } finally {
      setIsLoadingReceipt(false);
    }
  }

  useEffect(() => {
    document.title = cartId ? 'Shopping cart — cart selected' : 'Shopping cart';
  }, [cartId]);

  return (
    <main>
      <CartHeader
        title='Shopping cart'
        description='Manage your cart and view your receipt.'
      />

      <section aria-label='Sign-in status'>
        {initialAuthenticated ? (
          <p>
            Signed in as{' '}
            {keycloak.tokenParsed?.preferred_username ?? 'authenticated user'}
          </p>
        ) : (
          <>
            <p>Sign in to manage your shopping cart.</p>
            <button type='button' onClick={handleSignIn} disabled={isSigningIn}>
              {isSigningIn ? 'Redirecting…' : 'Sign in'}
            </button>
          </>
        )}

        {signInError && <p role='alert'>{signInError}</p>}
      </section>

      {initialAuthenticated && (
        <>
          <section aria-labelledby='cart-heading'>
            <h2 id='cart-heading'>Your cart</h2>

            {cartId ? <p>Cart ID: {cartId}</p> : <p>No cart selected.</p>}

            <button
              type='button'
              onClick={handleCreateCart}
              disabled={isCreatingCart || cartId !== null}
            >
              {isCreatingCart ? 'Creating cart…' : 'Create cart'}
            </button>

            {cartError && <p role='alert'>{cartError}</p>}
          </section>

          {cartId && (
            <section aria-labelledby='receipt-heading'>
              <h2 id='receipt-heading'>Receipt</h2>

              <button
                type='button'
                onClick={handleLoadReceipt}
                disabled={isLoadingReceipt || isAddingProduct}
              >
                {isLoadingReceipt ? 'Loading receipt…' : 'Refresh receipt'}
              </button>

              {receiptError && <p role='alert'>{receiptError}</p>}

              {receipt && (
                <>
                  {receipt.lines.length === 0 ? (
                    <p>Your cart is empty.</p>
                  ) : (
                    <table>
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
                            <td>{line.quantity}</td>
                            <td>£{line.product.price}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}

                  <dl>
                    <dt>Subtotal</dt>
                    <dd>£{receipt.subtotal}</dd>
                    <dt>Discount</dt>
                    <dd>£{receipt.discount}</dd>
                    <dt>Total</dt>
                    <dd>£{receipt.total}</dd>
                  </dl>
                </>
              )}
            </section>
          )}

          {!cartId && <p>Create a cart before adding products.</p>}
          <ProductForm
            onProductSubmit={handleProductSubmit}
            disabled={!cartId || isLoadingReceipt}
            isSubmitting={isAddingProduct}
          />
          {productError && <p role='alert'>{productError}</p>}
          {productSuccess && <p role='status'>{productSuccess}</p>}
        </>
      )}
    </main>
  );
}

export default App;
