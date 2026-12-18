import { gql } from '@apollo/client';

export const LOGIN_WITH_GOOGLE_MUTATION = gql`
  mutation LoginWithGoogle($idToken: String!, $role: UserRole) {
    loginWithGoogle(idToken: $idToken, role: $role) {
      token
      user {
        id
        email
        fullName
        role
      }
    }
  }
`;
