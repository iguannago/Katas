import CartHeader from './components/CartHeader.jsx';
import ProductForm from './components/ProductForm.jsx';
import Receipt from './components/Receipt.jsx';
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
    <main className='app-shell'>
      <CartHeader
        title='Shopping cart'
        description='Build your cart, keep track of the details, and see every saving.'
      />

      <section className='session-bar' aria-label='Sign-in status'>
        <div className='session-copy'>
          <span className={`session-dot${initialAuthenticated ? ' session-dot-active' : ''}`} aria-hidden='true' />
          {initialAuthenticated ? (
            <div>
              <p className='session-title'>
                Signed in as{' '}
                <strong>{keycloak.tokenParsed?.preferred_username ?? 'authenticated user'}</strong>
              </p>
              <p className='session-description'>Your cart is private to your account.</p>
            </div>
          ) : (
            <div>
              <p className='session-title'>A cart of your own</p>
              <p className='session-description'>Sign in to manage your shopping cart.</p>
            </div>
          )}
        </div>
        {!initialAuthenticated && (
          <button className='button-primary' type='button' onClick={handleSignIn} disabled={isSigningIn}>
            {isSigningIn ? 'Redirecting…' : 'Sign in'}
          </button>
        )}
        {initialAuthenticated && <span className='status-badge'>Signed in</span>}
        {signInError && <p className='notice notice-error' role='alert'>{signInError}</p>}
      </section>

      {initialAuthenticated ? (
        <div className='workspace-grid'>
          <div className='workspace-controls'>
            <section className='panel cart-panel' aria-labelledby='cart-heading'>
              <div className='panel-heading'>
                <div>
                  <p className='eyebrow'>01 / Get started</p>
                  <h2 id='cart-heading'>Your cart</h2>
                </div>
                <span className={`status-badge${cartId ? '' : ' status-badge-neutral'}`}>
                  {cartId ? 'Active' : 'Not created'}
                </span>
              </div>

              {cartId ? (
                <div className='cart-reference'>
                  <span>Cart reference</span>
                  <code>{cartId}</code>
                </div>
              ) : (
                <p className='section-description'>Start with a fresh cart. Then add the products you need.</p>
              )}

              <button
                className='button-secondary button-full'
                type='button'
                onClick={handleCreateCart}
                disabled={isCreatingCart || cartId !== null}
              >
                {isCreatingCart ? 'Creating cart…' : 'Create cart'}
              </button>
              {cartError && <p className='notice notice-error' role='alert'>{cartError}</p>}
            </section>

            <div className='panel product-panel'>
              {!cartId && <p className='notice notice-info'>Create a cart before adding products.</p>}
              <ProductForm
                onProductSubmit={handleProductSubmit}
                disabled={!cartId || isLoadingReceipt}
                isSubmitting={isAddingProduct}
              />
              {productError && <p className='notice notice-error' role='alert'>{productError}</p>}
              {productSuccess && <p className='notice notice-success' role='status'>{productSuccess}</p>}
            </div>
          </div>

          <Receipt
            cartId={cartId}
            receipt={receipt}
            isLoading={isLoadingReceipt}
            error={receiptError}
            onRefresh={handleLoadReceipt}
            disabled={isAddingProduct}
          />
        </div>
      ) : (
        <section className='welcome-panel' aria-labelledby='welcome-heading'>
          <div className='welcome-intro'>
            <p className='eyebrow'>A clearer way to shop</p>
            <h2 id='welcome-heading'>From your first item<br />to your final total.</h2>
            <p>Keep your products together and your receipt easy to read. Sign in to get started.</p>
          </div>
          <ol className='welcome-steps'>
            <li><span aria-hidden='true'>01</span><div><h3>Create your cart</h3><p>A fresh start, just for you.</p></div></li>
            <li><span aria-hidden='true'>02</span><div><h3>Add your products</h3><p>One unit at a time, with clear prices.</p></div></li>
            <li><span aria-hidden='true'>03</span><div><h3>Check your receipt</h3><p>Every item, saving and total in one place.</p></div></li>
          </ol>
        </section>
      )}
      <footer className='page-footer'>A simple cart. All the details.</footer>
    </main>
  );
}

export default App;
