#ifndef SIGNAL_BITS_H
# define SIGNAL_BITS_H

/* The server acknowledges every bit; the client gives up after this long */
# define ACK_TIMEOUT_US 5000000
# define ACK_POLL_US 10

# include <sys/types.h>
# include <signal.h>
# include "libft.h"

typedef struct sigaction	t_sigaction;

#endif
